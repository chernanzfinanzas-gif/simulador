/* grupo-motor.js · 10-dic (Carlos: «vamos con grupo y carrera»). PASO 1: el motor de bots del simulador viejo (v400), copiado TAL CUAL:
   liebres y fantasma, narración, rebufo, pelotón, abanicos, curvas, grupeta por zonas con relevos, carrera con bots (perfiles, W′, tácticas, ataques),
   incidentes, glucógeno y comida, metas y clasificación. Alrededor, una capa que le da lo que esperaba del viejo (la ruta cada 10 m, tus vatios,
   la sesión) a partir del simulador nuevo. El dibujo en 3D llega en el paso 2: aquí la escena está vacía y no se dibuja nada. */
(function(){
/* ---------- capa: lo que el motor viejo tomaba de su página ---------- */
const NODOS = new Map(), AISLADOS = new Set(['marcador', 'rotulo']);   /* 10-dic: en el nuevo, «marcador» es tu panel de datos y «rotulo» el narrador del paisaje: el motor no los toca */
const $ = id => (!AISLADOS.has(id) && document.getElementById(id)) || NODOS.get(id) || (NODOS.set(id, Object.assign(document.createElement('div'), { id, hidden: true })), NODOS.get(id));   /* 10-dic: las ventanas que aún no existen, cerradas (si no, el panel de carrera creía la clasificación abierta y se escondía) */   /* sus casillas y paneles: si no existen aquí, unos de mentira fuera de la página */
const log = t => { try { console.log('[grupo] ' + t); } catch(e) {} }, estado = () => {};
const AVISOS = []; const avisar = t => { AVISOS.push(t); try { window.GRUPO_AVISO && GRUPO_AVISO(t); } catch(e) {} }, aviso3d = (t) => avisar(t);
const dibujar = () => {}, modoBotonEmpezar = () => {}, prepararTramos = () => {}, pintarTramosRivales = () => {};
const tramos = { lista: [] }, demo = {}, LIBRE = { activo: false }, techo = { recorte: 0 }, pala = { I: 0, D: 0, t: null };
const mapa = { m: null, rivales: [], metas: null }, cuenta = { activa: false, hecha: false };
/* 10-dic · paso 2: la escena es la del simulador nuevo (sólo mientras hay grupo); dVis es tu sitio dibujado */
const v3 = { get escena() { return DIB.on && window.v3 ? window.v3.escena : null; }, activo: true, nImg: 0, dVis: null, latBase: 0, kFilas: 1, latYo: 0.5 }, DIB = { on: false };
const CI = () => window.CICLISTA || {};
function hacerCiclista(K, op) { return CI().hacerCiclista(K, op); }
function conCanyon(g, K) { return CI().conCanyon ? CI().conCanyon(g, K) : Promise.resolve(g); }
function posarPiernas(g) { try { CI().posarPiernas(g); } catch (e) {} }
function girarCanyon(u, a) { try { CI().girarCanyon(u, a); } catch (e) {} }
const COLORES_CICLISTA = { maillot: 0x1f6feb, franja: 0xf0883e, culotte: 0x15181c, piel: 0xe0b48a, casco: 0xf2f2f2, cuadro: 0xf2f2f2, detalle: 0xda3633, zapatilla: 0x16181b };
const _bq = new THREE.Quaternion(), _bv = new THREE.Vector3(), _bw = new THREE.Vector3();
function posarBrazo(g, f, que){ const B = g.userData.brazoComer; if (!B) return; { const beb = que === 'trago' && f > 0.04; if (B.bidon) B.bidon.visible = beb; if (g.userData.bidonBici) g.userData.bidonBici.visible = !beb; }
  if (f <= 0.001) { if (B.f) { B.piv.quaternion.identity(); B.pivA.quaternion.identity(); B.f = 0; } return; } B.f = f;
  const boca = g.userData.boca || B.h.clone().add(new THREE.Vector3(0.1, 0.22, 0.1)), T = B.mano.clone().lerp(boca, f), L1 = B.codo.distanceTo(B.h), L2 = B.mano.distanceTo(B.codo);
  const d = new THREE.Vector3().subVectors(T, B.h); let D = Math.min(d.length(), L1 + L2 - 0.002); D = Math.max(D, Math.abs(L1 - L2) + 0.01); d.normalize();
  const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const polo = new THREE.Vector3(-0.6, -1, -0.2); polo.addScaledVector(d, -polo.dot(d)).normalize();   /* codo hacia abajo y hacia fuera (lado derecho = -x) */
  const E = B.h.clone().addScaledVector(d, a).addScaledVector(polo, hh), Tm = B.h.clone().addScaledVector(d, D);
  _bv.subVectors(B.codo, B.h).normalize(); _bw.subVectors(E, B.h).normalize(); B.piv.quaternion.setFromUnitVectors(_bv, _bw);
  _bv.subVectors(B.mano, B.codo).normalize(); _bw.subVectors(Tm, E).normalize(); _bq.copy(B.piv.quaternion).invert(); _bw.applyQuaternion(_bq); B.pivA.quaternion.setFromUnitVectors(_bv, _bw); }
/* curva del gesto a partir de los segundos que lleva la toma: sube en 0,7 s, se queda ~1,6 s (algo más bebiendo) y baja en 0,7 s */
function gestoComer(T){ if (!T) return 0; const t = T.t || 0, hold = T.que === 'trago' ? 2.2 : 1.6, up = 0.7, dn = 0.7, e = x => x * x * (3 - 2 * x);
  if (t < up) return e(t / up); if (t < up + hold) return 1; if (t < up + hold + dn) return e(1 - (t - up - hold) / dn); return 0; }
/* el sitio de la ruta a d metros, en coordenadas del 3D (x, altura, -y), entre los puntos de cada 10 m */
function puntoVia(d) { const P = ruta.pts; if (!P.length) return new THREE.Vector3(); const f = Math.max(0, Math.min(P.length - 1.001, d / 10)), i = Math.floor(f), t = f - i, a = P[i], b = P[i + 1] || a;
  const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = (a.eleBruta ?? a.ele) + ((b.eleBruta ?? b.ele) - (a.eleBruta ?? a.ele)) * t, zv = window.alturaPistaSim ? alturaPistaSim(x, y, z) : z; return new THREE.Vector3(x, Math.max(z, zv), -y); }   /* 10-dic: los corredores, encima del suelo que se ve, como tú */
function colocarEnVia(g, d, lateral, sentido, alto){
  const a = puntoVia(d - 2), b = puntoVia(d + 2), p = puntoVia(d); let tx = b.x - a.x, tz = b.z - a.z; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
  p.x += -tz * lateral; p.z += tx * lateral; p.y += alto;          // lateral > 0: a la derecha de la marcha de la ruta
  const dy = alto > 0.1 ? (b.y - a.y) / L : 0; if (alto > 0.1) p.y += 0.02;   /* v286 (Carlos: «las ruedas van un poco hundidas, sobre todo en tierra»): la bici iba siempre horizontal y en cuesta una rueda se metía en el suelo; ahora se inclina con la pendiente */
  g.position.copy(p); g.lookAt(p.x + tx * sentido, p.y + dy * sentido, p.z + tz * sentido); }
const sesion = { corriendo: false, pausa: false, espect: false, demo: false, tTotal: 0, tRodado: 0, incid: null, tLlegada: null, zwoRuta: false, difMin: 0, difMax: 0, bloques: [], registro: [], inicio: 0, neutralRef: null, tRueda: 0, mediasVivo: null };
const ruta = { activa: false, nombre: '', pts: [], total: 0, dist: 0, tramos: null, id: '' };
const vivo = { w: 0, c: 0, p: 0, v: 0, tW: 0, tP: 0, rebufo: 0 };
const velYo = { v: 0, t: 0 };
const DIF = () => (window.difRodillo ? window.difRodillo() : 100),   /* 10-dic: la dificultad del rodillo, como el viejo */ TECHO = () => { try { const v = +localStorage.getItem(CLAVE('simulador-techo-pulso')); return v >= 90 ? v : null; } catch(e) { return null; } };
const DIF_EF = () => DIF();
const kmHechos = () => ruta.dist, libreSinCarrera = () => false, libreCompa = () => 0;
const llueve = () => { try { return !!((window.PTD && PTD.tiempo === 'si') || (document.getElementById('lluvia3d') || {}).value === 'si'); } catch(e) { return false; } }   /* 11-dic (Carlos: «si elijo una carrera con lluvia, ¿la app sabe que el paso por curva es menor?»): antes, siempre seco */, firmeMojado = () => 'el asfalto mojado', mayus = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const anchoEn = d => { try { const p = puntoEn(d), c = window.C5 && C5.carreteraCerca && C5.carreteraCerca(p.x, p.y); if (c && c.w >= 1.5 && c.w < 8) return c.w; } catch(e) {} return 3; };
const hablarCola = () => {};   /* 10-dic: espSeguido, de verdad, más abajo (ver una carrera) */
const velocidadRuta = () => velYo.v;   /* tu velocidad la calcula el simulador nuevo (pasoCirc) */
const leerLogReserva = () => { try { return JSON.parse(localStorage.getItem(CLAVE('simulador-wprima-log')) || '[]'); } catch(e) { return []; } };
function apuntarReserva(de, a, motivo){ if (!pedaleoReal()) return; const L = leerLogReserva(); L.push({ fecha: new Date().toISOString(), de, a, motivo }); while (L.length > 100) L.shift(); try { localStorage.setItem(CLAVE('simulador-wprima-log'), JSON.stringify(L)); } catch(e) {} }
const MAD = null, mallaIglesia = () => null, modeloCoche = () => Promise.reject(new Error('sin 3D'));
const biciDe = u => { try { return CI().biciDe(u); } catch (e) { return u; } }, BICIS = {};
/* el aparato de comida y los coches de equipo son del 3D (paso 2) */
const cocheEquipoNada = () => null;

const USUARIOS = {
  carlos: { nombre: 'Carlos', ftp: 182, colores: { biciCanyon: 0x2f6b47 }, op: { firma: 'KhB', dorsal: '22', barba: true } },
  susana: { nombre: 'Susana', ftp: 100,
            colores: { maillot: 0xc8a2e8, franja: 0xd4af37, casco: 0xf4f0fa, detalle: 0xd4af37 },
            op: { dorsal: '21', pelo: 0x5a3a24, coleta: true, gafas: ['#fff1a8', '#e8b93a', '#b07ad8', '#3d1f5c'] } }
};
let USUARIO = 'carlos'; try { const u = localStorage.getItem('simulador-usuario'); if (u && USUARIOS[u]) USUARIO = u; } catch(e) {}
const U = USUARIOS[USUARIO], CLAVE = k => USUARIO === 'carlos' ? k : k + '-' + USUARIO;
const FTP = () => { let v = 0; try { v = +localStorage.getItem(CLAVE('simulador-ftp')); } catch(e) {} return Math.max(50, v || U.ftp); };
const DIVISIONES = window.DIVISIONES || [[3.5, 1, 'Pro'], [3.0, 2, 'Continental'], [2.6, 3, 'Élite'], [2.2, 4, 'Máster'], [1.8, 5, 'Amateur'], [0, 6, 'Cicloturista']];
function divisionDe(wkg){ for (const [m, n, t] of DIVISIONES) if (wkg >= m) return { n, t }; return { n: 6, t: 'Cicloturista' }; }
let pesoChar = null, pesoBiciKg = null;
const pesoUsuario = () => { try { if (USUARIO === 'carlos' && localStorage.getItem(CLAVE('simulador-peso-amano')) !== '1') { const b = window.PESO_APP && PESO_APP.carlos; if (b && b.kg > 30) return +b.kg; }
  const v = +localStorage.getItem(CLAVE('simulador-peso')); return v > 30 ? v : (window.Rodar && Rodar.kg) || null; } catch(e) { return null; } };
const TIPOS_BICI = { aero: { nombre: 'Aero', kg: 7.8, aire: 0.955, ic: '💨' }, polivalente: { nombre: 'Polivalente', kg: 7.2, aire: 1, ic: '⚖️' }, escaladora: { nombre: 'Escaladora', kg: 6.6, aire: 1.035, ic: '⛰️' } };
function tipoBici(k){ const P = (CI().BICIS || BICIS)[k] || {};   /* 12-dic: el catálogo de bicis está en ciclista-motor.js; aquí BICIS estaba vacío y todas contaban como polivalentes */ return P.tipo || (P.modelo === 'clasica' ? 'escaladora' : 'polivalente'); }
function tipoDe(u){ try { return TIPOS_BICI[tipoBici(biciDe(u))] || TIPOS_BICI.polivalente; } catch(e) { return TIPOS_BICI.polivalente; } }
function tipoMio(){ try { return TIPOS_BICI[tipoBici(biciDe(USUARIO))]; } catch(e) { return TIPOS_BICI.polivalente; } }
const kgEquipo = () => tipoMio().kg + 1.8;   /* bici + ropa, zapatillas, bidón */
const PESO_TOTAL = () => pesoUsuario() ? pesoUsuario() + kgEquipo() : (pesoBiciKg || 80) + kgEquipo() - 9;
function haversine(a, b){ const R = 6371000, r = x => x * Math.PI / 180; const dLa = r(b.lat - a.lat), dLo = r(b.lon - a.lon);
  const h = Math.sin(dLa/2)**2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo/2)**2; return 2 * R * Math.asin(Math.sqrt(h)); }
const puntoEn = d => ruta.pts[Math.min(ruta.pts.length - 1, Math.max(0, Math.round(d / 10)))];
// Como Zwift: la pendiente se multiplica por la dificultad, y en las bajadas además se manda la mitad.
const pendReal = d => puntoEn(d).pend;   // v214: la pendiente de verdad (para saber si es una bajada; la física usa la aplicada)
const pendRodillo = d => { const g = puntoEn(d).pend * DIF_EF() / 100; return g < 0 ? g / 2 : g; };   /* la del viejo, tal cual: ya sólo para la resistencia de la bici */
/* 22-dic (Carlos, en carrera: «al 10% de bajada y no paso de 40 km/h»): rodando solo se arregló el 18-dic (rodar-motor, BAJADA_REAL) pero con corredores la velocidad seguía con la mitad de la bajada.
   Ahora, tú y ellos, con la bajada entera (sin la dificultad, que es del rodillo); subiendo, igual que antes. window.BAJADA_REAL = false: como antes */
/* 22-dic, 12:20 (Carlos: «reducir la dificultad del rodillo, pero que la cuesta siguiera respetando los vatios a lo que voy para la velocidad»): también subiendo. Con el 40 % la subida de Los Sanleonardos
   salía en 16 min en vez de 32. La dificultad es sólo la dureza de la Kickr. window.SUBIDA_REAL = false: como antes */
const pendAplicada = d => { const p = puntoEn(d).pend; return (p < 0 ? window.BAJADA_REAL : window.SUBIDA_REAL) !== false ? p : pendRodillo(d); };
var vientoCtx = 0;   // viento de cara (m/s) para el ciclista que se está calculando
var viento = { kmh: 0, desde: 0, azar: false };
function cargarViento(){ let c = null; try { c = JSON.parse(localStorage.getItem('simulador-viento') || 'null'); } catch(e) {} c = c || { kmh: 0, dir: 'azar' };
  viento.kmh = +c.kmh || 0; viento.azar = c.dir === 'azar'; viento.desde = viento.azar ? (viento.desde || Math.random() * 360) : +c.dir; viento.cfg = c; }
function guardarViento(c){ try { localStorage.setItem('simulador-viento', JSON.stringify(c)); } catch(e) {} if (c.dir === 'azar') viento.desde = Math.random() * 360; cargarViento(); }
cargarViento();
const RUMBOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], nombreRumbo = g => RUMBOS[Math.round(((g % 360) + 360) % 360 / 45) % 8];
function rumboEn(d){ if (!ruta.activa || !ruta.pts || ruta.pts.length < 2) return 0; const a = puntoEn(Math.max(0, d - 15)), b = puntoEn(Math.min(ruta.total, d + 15));
  if (!a || !b || a.lat == null) return 0; const r = x => x * Math.PI / 180, y = Math.sin(r(b.lon - a.lon)) * Math.cos(r(b.lat)), x = Math.cos(r(a.lat)) * Math.sin(r(b.lat)) - Math.sin(r(a.lat)) * Math.cos(r(b.lat)) * Math.cos(r(b.lon - a.lon));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; }
// componentes en m/s: cara (+ de cara, − de espalda) y lado (+ te da por la izquierda, empuja hacia la derecha)
function vientoEn(d){ if (!viento.kmh) return { cara: 0, lado: 0 }; const W = viento.kmh / 3.6, rel = (viento.desde - rumboEn(d)) * Math.PI / 180;
  return { cara: W * Math.cos(rel), lado: -W * Math.sin(rel) }; }
const vientoCara = d => vientoEn(d).cara;
const cdaDe = (hM, kg) => 0.88 * (0.0267 * Math.pow(hM, 0.725) * Math.pow(kg, 0.425) + 0.1674);
let qYoCache = null, qYoT = 0;
function qYo(){ if (qYoCache && Date.now() - qYoT < 2000) return qYoCache; const kg = pesoUsuario() || (PESO_TOTAL() - kgEquipo()), h = (+(localStorage.getItem('simulador-altura') || 178) || 178) / 100; qYoT = Date.now(); return qYoCache = { m: PESO_TOTAL(), cda: cdaDe(h, kg) * tipoMio().aire }; }   /* v368: el aire de tu bici */
// vatios que hacen falta para ir a v (m/s): la cuenta inversa, para que un bot se quede a rueda sin pasar al de delante
function potenciaPara(v, pend, reb, q, vw = vientoCtx){ q = q || qYo(); const m = q.m, g = 9.81, th = Math.atan(pend / 100);
  return Math.max(0, (m*g*Math.sin(th) + 0.004*m*g*Math.cos(th) + 0.5 * 1.205 * q.cda * (1 - (reb || 0)) * (v + vw) * Math.abs(v + vw)) * v / 0.975); }
function velocidadFisica(w, pend, reb, q, vw = vientoCtx){
  q = q || qYo(); const m = q.m, g = 9.81, th = Math.atan(pend / 100), P = w * 0.975, aire = 0.5 * 1.205 * q.cda * (1 - (reb || 0));   // reb: rebufo (0–0,45), rebaja el aire
  const potencia = v => (m*g*Math.sin(th) + 0.004*m*g*Math.cos(th) + aire*(v + vw)*Math.abs(v + vw)) * v;   // vw: viento de cara (+) o de espalda (−)
  let lo = 0, hi = 25; if (potencia(hi) < P) return hi;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (potencia(mid) < P) lo = mid; else hi = mid; }
  return lo;
}

// ===================== rivales: fantasma (tu mejor vuelta) y liebres (w/kg) =====================
const LIEBRES_INICIALES = [ { id:'l1', nombre:'Liebre 1,7', media:1.7, max:3.0, min:1.3, color:'#f0883e', activa:true },
                            { id:'l2', nombre:'Liebre 2,2', media:2.2, max:3.5, min:1.6, color:'#3fb950', activa:false },
                            { id:'l20', nombre:'Liebre 2', media:2.0, max:3.5, min:1.5, color:'#39c5cf', activa:false },
                            { id:'l25', nombre:'Liebre 2,5', media:2.5, max:4.4, min:1.9, color:'#d2a8ff', activa:false },
                            { id:'l275', nombre:'Liebre 2,75', media:2.75, max:4.8, min:2.1, color:'#f2cc60', activa:false },
                            { id:'l30', nombre:'Liebre 3', media:3.0, max:5.3, min:2.3, color:'#e5534b', activa:false },
                            /* 10-dic (Carlos: «¿puedes poner más liebres para dar variedad?»): seis más, con la misma proporción máximo/mínimo que las del viejo */
                            { id:'l15', nombre:'Liebre 1,5', media:1.5, max:2.6, min:1.15, color:'#8b949e', activa:false },
                            { id:'l18', nombre:'Liebre 1,8', media:1.8, max:3.15, min:1.37, color:'#ff9bce', activa:false },
                            { id:'l24', nombre:'Liebre 2,4', media:2.4, max:4.2, min:1.83, color:'#56d364', activa:false },
                            { id:'l325', nombre:'Liebre 3,25', media:3.25, max:5.7, min:2.48, color:'#ff7b72', activa:false },
                            { id:'l35', nombre:'Liebre 3,5', media:3.5, max:6.1, min:2.67, color:'#79c0ff', activa:false },
                            { id:'l40', nombre:'Liebre 4', media:4.0, max:7.0, min:3.05, color:'#ffffff', activa:false } ];
let liebres = LIEBRES_INICIALES.map(x => Object.assign({}, x));
try { const g = JSON.parse(localStorage.getItem(CLAVE('simulador-liebres')) || 'null'); if (Array.isArray(g)) liebres = g; } catch(e) {}
// las de serie que falten (las nuevas del 19-nov) se añaden una vez, apagadas; las que hayas borrado no vuelven
try { if (localStorage.getItem(CLAVE('simulador-liebres-serie')) !== '3') { for (const x of LIEBRES_INICIALES) if (!liebres.some(y => y.id === x.id)) liebres.push(Object.assign({}, x)); localStorage.setItem(CLAVE('simulador-liebres-serie'), '3'); localStorage.setItem(CLAVE('simulador-liebres'), JSON.stringify(liebres)); } } catch(e) {}
const guardarLiebres = () => { try { localStorage.setItem(CLAVE('simulador-liebres'), JSON.stringify(liebres)); } catch(e) {} };
const fantasmaActivo = () => { try { return localStorage.getItem(CLAVE('simulador-fantasma-activo')) !== '0'; } catch(e) { return true; } };
const claveRutaDe = (id, sentido) => 'simulador-fantasma-' + id + '|' + sentido;
const claveRuta = () => ruta.tramos && ruta.tramos.ruta && !ruta.tramos.ruta.strava ? claveRutaDe(ruta.tramos.ruta.id, ruta.tramos.sentido) : 'simulador-fantasma-gpx|' + (ruta.nombre || '') + '|' + Math.round(ruta.total || 0);
const leerFantasma = clave => { try { return JSON.parse(localStorage.getItem(CLAVE(clave)) || 'null'); } catch(e) { return null; } };
const hms = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); };
const pesoCiclista = () => pesoUsuario() || pesoBiciKg || U.pesoKg || 75;
// Potencia de la liebre según la pendiente: aprieta en subida, afloja en bajada, entre su mínimo y su máximo.
// La base se ajusta recorriendo la ruta entera antes de salir, para que la MEDIA en el tiempo sea la pedida.
function potLiebre(l, g){ const kg = pesoCiclista(); return Math.min(l.max * kg, Math.max(l.min * kg, l.base + (l.max - l.min) * kg / 10 * g)); }
function simularLiebre(l, d0){
  const paso = 2; let d = d0, t = 0, trabajo = 0;
  while (d < ruta.total - 1 && t < 6 * 3600) { const g = pendAplicada(d), P = potLiebre(l, g); d += Math.max(0.5, velocidadFisica(P, g)) * paso; t += paso; trabajo += P * paso; }
  return { t, media: t ? trabajo / t : 0 }; }
function calibrarLiebre(l, d0){
  const kg = pesoCiclista(), obj = l.media * kg; let lo = l.min * kg - 300, hi = l.max * kg + 300, r = null;
  for (let i = 0; i < 18; i++) { l.base = (lo + hi) / 2; r = simularLiebre(l, d0); if (r.media < obj) lo = l.base; else hi = l.base; }
  l.tPrevisto = r.t; l.mediaReal = r.media / kg; }
// ===================== narración de la carrera (20-nov): rótulo tipo tele arriba en el centro y voz opcional =====================
const FRASES = {
  ataque: ['⚡ ¡Ataca {n}! O tiene mucha fe o poca memoria', '⚡ {n} se pone de pie: ¡ataque!', '⚡ ¡{n} sale disparad{o}! Alguien le ha dicho que hay churros en meta', '⚡ Ataque de {n}: el resto se mira a ver quién tira', '⚡ {n} lo intenta. Valiente o inconsciente: lo sabremos en dos kilómetros'],
  tuAtaque: ['⚡ ¡Atacas! {l} {v} a tu rueda', '⚡ ¡Ataque de {yo}! {l} {v} detrás como un rayo', '⚡ ¡Arrancas! {l} {v} a por ti'],
  tuAtaqueSolo: ['⚡ ¡Atacas y nadie te sigue! O vas muy fuerte o no te toman en serio', '⚡ ¡Atacas! El pelotón te deja hacer… de momento', '⚡ Te vas solo. Nadie se atreve a seguirte'],
  escapada1: ['Se escapa {l}: {t} de ventaja', '{l} se va en solitario: {t}', '{l}, sol{o} delante con {t}'],
  escapada: ['Escapada de {k}: {l}, con {t} de ventaja', 'Se forma una escapada de {k}: {t} sobre el pelotón', '{k} valientes por delante con {t}. El pelotón, tranquilo… por ahora'],
  sube: ['La escapada sigue ganando: {t} (antes {a}). ¿Nadie tira?', 'La ventaja sube a {t}. En el pelotón se miran unos a otros', 'La escapada se va: {t}. Alguien tendrá que mojarse'],
  baja: ['La ventaja baja: de {a} a {t}. El pelotón huele sangre', 'La escapada pierde fuelle: {t} (antes {a})', 'Se acerca el pelotón: {t}. Los de delante empiezan a mirar atrás'],
  mantiene: ['La escapada mantiene {t}. Pulso a pulso', 'Ni sube ni baja: {t} de ventaja'],
  caza: ['El pelotón caza a la escapada. Gracias por participar', 'Se acabó la aventura: escapada neutralizada', 'Todo junto otra vez. Los escapados, a esconderse a rueda'],
  escapadaYo: ['Te escapas: {t} de ventaja', 'Vas solo delante con {t}', 'Te has ido en solitario: {t} de ventaja'],   /* 11-dic: decía «Se escapa tú» */
  corte: ['¡Corte en el pelotón! Grupo de {k} delante', 'El pelotón se parte: {k} por delante y el resto a perseguir', '¡Abanico… digo, corte! Se van {k} por delante'],
  descolgado: ['{n} se queda… que alguien le guarde la cena', '{n} se descuelga. Hoy no es su día', 'Se va quedando {n}. Ánimo, que la meta no se mueve'],
  revienta: ['💥 {n} ha reventado. Se le ve mirando el paisaje', '💥 {n} se ha quedado sin gasolina', '💥 A {n} se le acabaron las pilas'],
  quedan: ['Quedan {k} km', '{k} km para meta: empieza lo bueno', 'A {k} km de meta. Quien quiera algo, que lo vaya pensando'],
  ultimoKm: ['🚩 ¡Último kilómetro! Ahora o nunca', '🚩 Bandera roja: último kilómetro', '🚩 ¡Último kilómetro! Se acabaron las excusas'],
  m300: ['¡300 metros! ¡A tope!', '¡Últimos 300 metros: se lanza el sprint!', '¡300 metros! Que nadie se guarde nada'],
  puerto500: ['⛰ Alto a 500 metros. Manda en la montaña: {n}', '⛰ Se acerca el alto: 500 metros. Hay puntos en juego'],
  volante500: ['⚡ Meta volante a 500 metros: hay puntos en juego', '⚡ Sprint intermedio a 500 metros. ¿Quién se anima?'],
  cabeza: ['{yo}, llevas dos kilómetros en cabeza… ¿cobras por tirar? Métete a rueda', 'Mucho tiempo delante, {yo}: el resto te lo agradece, tus piernas no', 'Tirando del grupo como un tractor. Generos{oy}, pero eso se paga al final'],
  cola: ['{yo}, vas en cola y colgándote: si el grupo se estira, te cortan. Sube unas posiciones', 'Cuidado, {yo}: vas colgando del grupo. Mejor hacia el medio, que ahí se gasta menos'],
  tranquilo: ['El grupo rueda tranquilo. Demasiado tranquilo…', 'Calma en carrera: solo se oye el zumbido de las ruedas', 'Pelotón de paseo. Alguien tendrá que mover esto'],
  gana: ['🏁 ¡{n} gana la carrera en {t}!', '🏁 ¡Victoria de {n}! {t}', '🏁 {n} levanta los brazos en {t}'],
  tuMeta: ['🏁 ¡Cruzas la meta {p}º! Sigue rodando hasta el final', '🏁 ¡Meta! Llegas {p}º. Ahora, a soltar piernas'],
  tuGanas: ['🏁 ¡GANAS LA CARRERA! Brazos arriba, {yo}', '🏁 ¡Victoria! Nadie ha podido contigo'] };
function frase(tipo, d){ const L = FRASES[tipo] || [tipo]; let t = L[Math.floor(Math.random() * L.length)]; const FEM = /^(Marta|Lucía|Bea|Elena|Nuria|Inés|Sara|Carmen|Alba|Lola|Susana)$/; d = Object.assign({ yo: (U && U.nombre) || 'ti' }, d || {}); d.o = FEM.test(d.n || '') ? 'a' : 'o'; d.oy = FEM.test(d.yo) ? 'a' : 'o'; for (const k in d) t = t.split('{' + k + '}').join(d[k]); return t; }
const NARR = { cola: [], t: 0, ult: {}, ultimaAlguna: 0, nivel: 'normal', voz: true };
try { NARR.nivel = localStorage.getItem('simulador-narracion') || 'normal'; NARR.voz = localStorage.getItem('simulador-voz') !== '0'; } catch(e) {}
const PRIO = { alta: 3, media: 2, baja: 1 }, UMBRAL = { mucha: 1, normal: 2, poca: 3, nada: 9 };
// v161 (Carlos: «los comentarios dicen tiran DEN y COL, no el país»): las siglas sueltas se dicen con el nombre del país; las de detrás de un nombre, «(ITA)», se quedan en el texto pero no se leen en voz
function conPaises(t){ if (typeof SIGLA_PAIS === 'undefined') return t; const P = {}; for (const k in SIGLA_PAIS) P[SIGLA_PAIS[k]] = k;
  return t.replace(/(^|[^(A-Za-zÁÉÍÓÚÑáéíóúñ])([A-Z]{3})(?![A-Za-z)])/g, (m, a, sg) => P[sg] ? a + P[sg] : m); }
function apuntarCronica(quien, texto){ try { if (!texto || !sesion.corriendo || typeof carrera === 'undefined' || !carrera) return; const C = carrera.cronica || (carrera.cronica = []);
  const t = conPaises(texto), ult = C[C.length - 1]; if (ult && ult.texto === t) return; C.push({ t: sesion.tTotal || 0, km: (sesion.espect && espSeguido() ? espSeguido().d : ruta.dist) / 1000, quien, texto: t }); if (C.length > 1500) C.shift(); } catch(e) {} }
window.CRONICA_SIM = () => { try { return (typeof carrera !== 'undefined' && carrera && carrera.cronica) || []; } catch (e) { return []; } };   /* 11-dic: al registro, para ver qué quiso decir la carrera */
function narrar(prio, texto, clave){
  if (texto && prio !== 'baja') apuntarCronica('N', texto);   // v162: la crónica se apunta aunque vayas acelerado
  if (!texto || PRIO[prio] < (UMBRAL[NARR.nivel] || 2)) return;
  if (/^(esc|evo|caza|cazada|fugaSale|corte|ventaja|tranq|q\d+|desc|at|atk)/.test(clave || '') && typeof rivales !== 'undefined' && rivales.lista.some(r => r.tipo === 'bot' && r.llego)) return;   // v156: ya hay ganador
  if (sesion.demo && (demo.x || 1) > 1 && prio === 'baja') return;
  const k = clave || texto, ahora = Date.now(); if (NARR.ult[k] && ahora - NARR.ult[k] < (prio === 'baja' ? 60000 : 20000)) return; NARR.ult[k] = ahora;
  texto = conPaises(texto); try { if (window.NARRADOR) NARRADOR.narrar(prio, texto, 'grupo:' + k); } catch(e) {}   /* 10-dic (Carlos: «he pasado por el árbol centenario y los narradores no han dicho nada»): un solo narrador; el de carrera cortaba la voz del otro */
  try { comentarioPara(clave || '', texto, prio); } catch(e) {} }
// v156: el comentarista (Marga) contesta al narrador (Andrés) con el porqué, datos de la ficha y consejos
const LOC = { N: '🎙 Andrés · narrador', C: '💬 Marga · comentarista' };
function comentar(prio, texto, clave, cada){ if (!texto || PRIO[prio] < (UMBRAL[NARR.nivel] || 2)) return;
  if (sesion.demo && (demo.x || 1) > 1) { const k = 'CR:' + (clave || texto), a = sesion.tTotal || 0; NARR.ultC = NARR.ultC || {}; if (!(NARR.ultC[k] != null && a - NARR.ultC[k] < 120)) { NARR.ultC[k] = a; apuntarCronica('C', texto); } return; }
  const k = 'C:' + (clave || texto), ahora = Date.now(); if (NARR.ult[k] && ahora - NARR.ult[k] < (cada || 60000)) return;
  if (prio !== 'alta' && ahora - (NARR.tCom || 0) < 20000) return; NARR.ult[k] = NARR.tCom = ahora; apuntarCronica('C', texto);
  texto = conPaises(texto); try { if (window.NARRADOR) NARRADOR.comentar(prio, texto, 'grupo:' + k, cada); } catch(e) {} }
function comentarioPara(clave, texto, prio){
  if (typeof rivales === 'undefined' || !carrera || !sesion.corriendo) return;
  const B = rivales.lista.filter(r => r.tipo === 'bot' && r.ficha); if (B.some(b => b.llego) && clave !== 'gana') return; if (sesion.espect && /^(incYo|chupa|cola|cabeza)$/.test(clave)) return;
  const  yo = (U && U.nombre) || '', resta = Math.max(0, (typeof dMeta === 'function' ? dMeta() : ruta.total) - ruta.dist), km = n => (n / 1000).toFixed(n < 10000 ? 1 : 0).replace('.', ',');
  const f = b => b.ficha.sexo === 'M', tipo = b => { const t = (PERFILES[b.tipoP] || {}).nom || b.tipoP; return f(b) ? t.replace('escalador', 'escaladora') : t; }, un = b => f(b) ? 'una' : 'un', el = b => f(b) ? 'la' : 'el';
  const quien = () => B.filter(b => texto.includes(b.nombre)).sort((a, b) => b.nombre.length - a.nombre.length)[0];
  const ficha = b => b.nombre + ': ' + b.ficha.edad + ' años, ' + Math.round(b.kg) + ' kilos, ' + tipo(b) + ' de ' + b.pais;
  const pend = typeof pendAplicada === 'function' ? pendAplicada(ruta.dist) : 0, G = (VIG && VIG.G) || null;
  const regla = t => t > resta / 1000 * 6 ? 'Con ' + km(resta) + ' km por delante, esa ventaja puede valer: la regla dice un minuto por cada diez kilómetros' : 'La regla es un minuto por cada diez kilómetros: con ' + km(resta) + ' km por delante, el pelotón los tiene controlados';
  const c = (txt, cl, cada, pr) => comentar(pr || prio, txt, cl || clave, cada);
  if (clave === 'fugaSale' || /^at/.test(clave)) { const b = quien(); if (!b) return;
    let t = b.rol === 'lider' ? 'Es ' + el(b) + ' líder de ' + b.pais + ': si se va, a los demás les toca cerrar' : b.rol === 'gregario' ? 'Es gregari' + (f(b) ? 'a' : 'o') + ' de ' + b.pais + ': ataca para que su líder vaya cómodo a rueda' : 'Outsider de ' + b.pais + (resta > 15000 ? ', y con ' + km(resta) + ' km por delante el pelotón le dejará hacer… de momento' : ': a estas alturas, esto ya va en serio');
    if (b.tipoP === 'escalador' && pend < 2) t += '. Y es ' + tipo(b) + ': en llano le va a costar'; else if (/^esprinter/.test(b.tipoP) && resta > 5000) t += '. Un esprínter atacando… igual va a por la meta volante'; else if (b.tipoP === 'escalador' && pend >= 4) t += '. Cuesta arriba, ' + un(b) + ' ' + tipo(b) + ' de ' + Math.round(b.kg) + ' kilos: ojo';
    return c(t, 'atq', 30000); }
  if ((clave === 'esc' || clave === 'evo') && resta > 3000) { const m = texto.match(/(\d+):(\d\d)/), t = m ? (+m[1]) * 60 + (+m[2]) : 0; const fuga = G && G[0] && !G[0].yo ? G[0].m : [];
    const esp = fuga.filter(x => x.equipo === 2 && !x.yo).length; return c(regla(t) + (esp ? '. Y hay ' + esp + ' de los nuestros dentro: España no tiene que tirar' : ''), 'esc', 90000); }
  if (clave === 'corte' && G && G.length > 1 && resta > 1000) { const del = new Set(G[0].m), fuera = B.filter(b => b.rol === 'lider' && b.equipo !== 2 && !del.has(b)).map(b => b.sigla);
    const t = fuera.length ? 'Se han quedado detrás los líderes de ' + fuera.slice(0, 3).join(', ') + (fuera.length > 3 ? ' y más' : '') + ': a sus gregarios les toca trabajar' : 'Todos los líderes están delante: a ellos este corte les viene de maravilla';
    return c(t + (sesion.espect ? '' : G[0].yo ? '. Y tú estás en el bueno, ' + yo : G[VIG.iy] ? '. Tú vas en el grupo ' + (VIG.iy + 1) : ''), 'corte', 60000, 'alta'); }
  if (clave === 'caza' || clave === 'cazada') return c('Ahora es cuando suele llegar el contraataque: todos han gastado persiguiendo', 'caza', 90000);
  if (/^tren/.test(clave)) { const b = quien(); if (!b) return; return c(ficha(b) + '. Con su equipo delante va protegid' + (f(b) ? 'a' : 'o') + ': la rueda buena es la de su último lanzador', 'tren', 30000); }
  if (/^inc\d/.test(clave)) { const b = B.find(x => clave === 'inc' + x.dorsal); if (!b) return;
    return c(resta < 3000 ? 'Al menos ha sido en los últimos 3 km: le dan el tiempo de su grupo' : b.rol === 'lider' ? 'Mala suerte para ' + b.pais + ': pierden a su líder. Si sus gregarios le esperan y se turnan, puede volver' : 'Es gregari' + (f(b) ? 'a' : 'o') + ': no es grave para ' + b.pais + ', su líder sigue en carrera', 'inc', 20000, 'alta'); }
  if (clave === 'incYo') return c(resta < 3000 ? 'Tranquilo, ' + yo + ': no pierdes tiempo, solo puestos' : 'Calma, ' + yo + '. Cuando vuelvas, no persigas a tope: reparte el esfuerzo' + (carrera.orden !== 'esperadme' && B.some(b => b.equipo === 2) ? '. Y pide a los tuyos que te esperen con el 9' : ''), 'incYo', 20000, 'alta');
  if (clave === 'chupa') return c('Tienen razón, ' + yo + ': en una fuga, si no relevas, te acaban atacando', 'chupa', 120000);
  if (/^q(10|5|3)$/.test(clave) && G) { const mio = G[VIG.iy], mios = mio ? mio.m.filter(x => !x.yo && x.equipo === 2).length : 0;
    if (sesion.espect) { const S = espSeguido(); return c(G.length === 1 ? 'Todo agrupado, ' + mio.n + ' corredores juntos' : 'Hay ' + G.length + ' grupos' + (S ? '. ' + S.nombre + ' va en el ' + (VIG.iy + 1) + 'º' + (VIG.iy > 0 ? ', a ' + hms(Math.round(Math.abs(G[0].dif))) + ' de la cabeza' : '') : ''), 'q', 60000); }
    return c(G.length === 1 ? 'Todo agrupado, ' + mio.n + ' corredores juntos' + (mios ? ', y ' + mios + ' de los tuyos contigo' : '') : 'Hay ' + G.length + ' grupos. Vas en el ' + (VIG.iy + 1) + 'º' + (mio.n > 1 ? ', con ' + (mio.n - 1) + ' más' : ', solo') + (mios ? ', ' + mios + ' de España' : '') + (VIG.iy > 0 ? '; la cabeza, a ' + hms(Math.round(Math.abs(G[0].dif))) : ''), 'q', 60000); }
  if (clave === 'uk' && G) { const del = G[0].m.filter(x => !x.yo && x.ficha); if (!del.length) return; const TF = tipoFinal().tipo;
    const fav = del.slice().sort((a, b) => (TF === 'llano' ? /^esprinter/.test(b.tipoP) - /^esprinter/.test(a.tipoP) || b.punta - a.punta : 0) || b.ftp / b.kg - a.ftp / a.kg)[0];
    return c('Mi favorit' + (f(fav) ? 'a' : 'o') + ' para este final ' + (TF === 'llano' ? 'llano' : TF === 'repecho' ? 'en repecho' : 'en subida') + ': ' + ficha(fav), 'uk', 60000, 'alta'); }
  if (clave === 'gana') { const b = quien(); if (!b) return; return c('Victoria de ' + un(b) + ' ' + tipo(b) + (b.rol === 'lider' ? ', y además el líder de su equipo: ' + b.pais + ' lo ha hecho perfecto' : b.rol === 'gregario' ? ': ¡un gregario! Hoy le dejaron libertad' : '') + (b.equipo === 2 ? '. ¡Y es de los nuestros: gana España!' : ''), 'gana', 60000, 'alta'); }
  if (/^pri/.test(clave)) { const b = quien(); if (!b) return; const pts = /⛰/.test(texto) ? b.mont : b.regu; if (pts) return c(b.nombre + ' ya suma ' + pts + (pts === 1 ? ' punto ' : ' puntos ') + (/⛰/.test(texto) ? 'de la montaña' : 'de la regularidad'), 'pri', 40000); }
  if (clave === 'salidaReal' && B.length > 5) { const top = B.slice().sort((a, b) => b.ftp / b.kg - a.ftp / a.kg)[0], np = new Set(B.map(b => b.pais)).size;
    return c(B.length + 1 + ' corredores de ' + np + ' países. Para mí, ' + el(top) + ' más fuerte sobre el papel: ' + ficha(top), 'salida', 600000, 'alta'); }
  if (clave === 'tranq') { const m = (carrera.metas || []).filter(x => x.d > ruta.dist && x.tipo !== 'meta').sort((a, b) => a.d - b.d)[0];
    const cerca = B.filter(b => Math.abs(b.d - ruta.dist) < 15); const b = cerca[Math.floor(Math.random() * cerca.length)];
    return c(m && Math.random() < 0.5 ? 'Lo próximo: ' + m.nombre + ' dentro de ' + km(m.d - ruta.dist) + ' km. Ahí habrá movimiento' : b ? (sesion.espect ? 'Por cierto, junto a ' + (espSeguido() || {}).nombre + ' va ' : 'Por cierto, a tu lado va ') + ficha(b) : '', 'tranqC', 240000, 'media'); }
}
function sinEmojis(t){ return t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim(); }
let vozEs = null, vocesEs = null; function hablar(t, quien){ if (!NARR.voz || !window.speechSynthesis || (sesion.demo && (demo.x || 1) > 1)) return;
  try { if (!vocesEs || !vocesEs.length) { const V = speechSynthesis.getVoices(); vocesEs = V.filter(v => /^es(-|_)ES/i.test(v.lang)).concat(V.filter(v => /^es/i.test(v.lang) && !/^es(-|_)ES/i.test(v.lang))); vozEs = vocesEs[0] || null; }
    const c = quien === 'C', u = new SpeechSynthesisUtterance(tiemposHablados(sinEmojis(t).replace(/\s*\([A-Z]{3}\)/g, ''))); u.lang = 'es-ES';
    // v159 (Carlos: «Andrés tiene voz de mujer»): se eligen por nombre; si no hay voz de hombre, a Andrés se le baja el tono
    const HOMBRE = /pablo|jorge|[aá]lvaro|ra[uú]l|diego|enrique|carlos|juan|antonio|jos[eé]|dar[ií]o|gonzalo|male|hombre|masculin/i, MUJER = /helena|laura|elvira|luc[ií]a|m[oó]nica|paulina|sabina|marisol|elena|isabel|ximena|dalia|female|mujer|femenin/i;
    const vH = vocesEs.find(v => HOMBRE.test(v.name) && !MUJER.test(v.name)), vM = vocesEs.find(v => MUJER.test(v.name)) || vocesEs.find(v => v !== vH);
    const v = c ? (vM || vocesEs[0]) : (vH || vocesEs.find(x => x !== vM) || vocesEs[0]); if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = c ? 1.0 : 1.1; u.pitch = c ? 1.08 : (vH ? 0.95 : 0.6);
    if (speechSynthesis.speaking) speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(e) {} }
// borde inferior de la barra de botones del 3D si está abierta (para no taparla)
function bajoBarra(){ const B = document.querySelector('#zonaRuta.carretera #panelMapa .barra'); if (!B || document.body.classList.contains('barraOculta')) return 0; const r = B.getBoundingClientRect(); return r.height ? Math.round(r.bottom + 8) : 0; }
function mostrarRotulo(t, quien){ const R = $('rotulo'); if (!R) return; if (R.parentNode !== document.body) document.body.appendChild(R);
  const T = $('tramo3d'), tr = T && T.style.display !== 'none' ? T.getBoundingClientRect() : null;
  R.style.top = Math.max(tr && tr.top < 200 && tr.height ? Math.round(tr.bottom + 8) : 12, bajoBarra()) + 'px';
  R.innerHTML = (quien ? '<span class="qn">' + LOC[quien] + '</span>' : '') + t.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]); R.classList.toggle('com', quien === 'C');
  R.classList.remove('ver'); void R.offsetWidth; R.classList.add('ver'); clearTimeout(R._t); R._t = setTimeout(() => R.classList.remove('ver'), Math.max(4600, t.length * 75)); }
setInterval(() => { if (!NARR.cola.length) return; const ahora = Date.now(), sig = NARR.cola[0];
  const hab = NARR.voz && window.speechSynthesis && speechSynthesis.speaking;
  if (hab && !(sig.prio >= 3 && NARR.prioHab < 3)) return;   // no se pisan, salvo lo urgente
  if (ahora - NARR.t < (sig.quien === 'C' ? 1500 : sig.prio >= 3 ? 2500 : 6000)) return; NARR.cola.shift(); NARR.t = NARR.ultimaAlguna = ahora; NARR.prioHab = sig.prio; mostrarRotulo(sig.texto, sig.quien); hablar(sig.texto, sig.quien); }, 400);
// ===================== rebufo, pelotón y carrera con bots (19-nov) =====================
// Rebufo: a rueda de alguien hace falta menos aire; con 3 o más delante (pelotón), más aún. Se apaga entre el 1 % y el 2 % de pendiente (regla de Carlos).
const REBUFO = { rueda: 0.35, peloton: 0.45 };
const rebufoPend = g => g <= 3.5 ? 1 : g >= 6 ? 0 : (6 - g) / 2.5;   // 20-nov (Carlos): entero hasta el 3,5 %, desaparece poco a poco hasta el 6 %
// 20-nov (Carlos): el rebufo depende del SITIO, no solo de la distancia. Justo a rueda (mismo carril) 0,30; en diagonal, menos;
// dentro del grupo, con gente a los dos lados, hasta 0,45; en la fila de fuera, la que da al viento, menos (≈ 0,37).
// otros: números (distancias, sin carril: liebres, como antes) u objetos { d, lat }; lat: tu carril (−0,9 izquierda, 0 centro, +0,9 derecha)
const CARRIL = 0.9;
// v214 (Carlos: «los abanicos»): con viento de lado fuerte, en diagonal solo caben K (≈ ancho de la vía / 0,7 m: carretera 12, tierra 7, carril bici 5).
// Los que van detrás del K-ésimo ruedan en fila por la cuneta, casi sin rebufo: gastan más, vacían la reserva y el grupo se parte en abanicos.
function abanicoEn(d){ const vt = vientoEn(d), L = Math.abs(vt.lado), C = Math.abs(vt.cara), g = pendAplicada(d);
  const grupeta = typeof rivales !== 'undefined' && rivales.lista.some(r => r.grupeta);   /* v233 (Carlos: «voy mucho tiempo fuera de rebufo» en grupeta con viento de lado): en grupeta no hay abanicos */
  let c = grupeta ? 0 : Math.max(0, Math.min(1, (L - 2.5) / 4)) * (L > 0.8 * C ? 1 : 0.5) * (g > 4 ? 0.2 : g > 2.5 ? 0.6 : 1);
  const an = typeof anchoEn === 'function' ? anchoEn(d) : 3, K = Math.max(4, Math.floor(2 * an / 0.7)), tot = L + C;
  return { c, K, s: tot > 0.5 ? Math.sign(vt.lado) || 1 : 1, Lmax: Math.max(CARRIL / 2, Math.floor(Math.max(0, an - 0.6) / CARRIL) * CARRIL) }; }
function rebufoEn(d, otros, lat, pos){ lat = lat || 0; let rueda = 0, n = 0, izq = 0, dch = 0;
  const vt = vientoEn(d), tot = Math.abs(vt.cara) + Math.abs(vt.lado), corr = tot > 0.5 ? Math.max(-0.9, Math.min(0.9, 0.9 * vt.lado / tot)) : 0;   // con viento de lado, el sitio bueno está en diagonal
  for (const o of otros) { const num = typeof o === 'number', od = num ? o : o.d, gap = od - d;
    if (gap > 0.3 && gap <= 12) n++;
    if (num || o.lat == null) { if (gap > 0.3 && gap <= 12) rueda = Math.max(rueda, gap <= 2 ? 1 : 1 - (gap - 2) / 10); continue; }
    const dl = o.lat + corr - lat;
    if (gap > 0.3 && gap <= 12 && Math.abs(dl) < 0.55) rueda = Math.max(rueda, gap <= 2 ? 1 : 1 - (gap - 2) / 10);   // justo a rueda
    else if (gap > 0.3 && gap <= 4 && Math.abs(dl) < 1.3) rueda = Math.max(rueda, 0.4 * (gap <= 2 ? 1 : 1 - (gap - 2) / 2));   // en diagonal
    if (gap > -3 && gap < 5) { if (dl < -0.45) izq++; else if (dl > 0.45) dch++; } }
  if (!rueda) return 0;
  let r = 0.30 * rueda + (n >= 3 ? 0.04 : 0) + (izq && dch ? 0.11 : izq || dch ? 0.03 : 0);
  if (pos != null && viento.kmh) { const A = abanicoEn(d); if (A.c > 0.15 && pos >= A.K) r = r * (1 - A.c) + Math.min(r, 0.08) * A.c; }   // v214: en la cuneta
  return Math.min(REBUFO.peloton, r) * rebufoPend(pendAplicada(d)); }
// v211 (Carlos: «el latigazo»): curvas cerradas de la ruta, medidas una vez (cada 10 m, giro entre 20 m antes y 20 m después)
function curvasRuta(){ if (ruta._curvas && ruta._curvas.total === ruta.total) return ruta._curvas.L; const L = [];
  if (ruta.activa && ruta.pts && ruta.pts.length > 2 && ruta.total > 100) { const dif = (a, b) => { const x = Math.abs(a - b) % 360; return x > 180 ? 360 - x : x; }, G = [];
    for (let d = 25; d < ruta.total - 25; d += 10) G.push({ d, g: dif(rumboEn(d + 20), rumboEn(d - 20)) });
    for (let i = 1; i < G.length - 1; i++) { const x = G[i]; if (x.g < 55 || x.g < G[i - 1].g || x.g < G[i + 1].g) continue; if (L.length && x.d - L[L.length - 1].d < 40) { if (x.g > L[L.length - 1].giro) L.pop(); else continue; }
      L.push({ d: x.d, giro: Math.round(x.g), vMax: x.g >= 150 ? 6 : x.g >= 110 ? 7.5 : x.g >= 80 ? 9.5 : 11.5 }); } }
  ruta._curvas = { total: ruta.total, L }; return L; }
function curvaDelante(d, hasta){ const L = curvasRuta(); let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].d < d - 15) lo = m + 1; else hi = m; } const C = L[lo]; return C && C.d - d <= hasta ? C : null; }
function curvaDetras(d, hasta){ const L = curvasRuta(); for (let i = L.length - 1; i >= 0; i--) { if (L[i].d <= d - 15) return d - L[i].d <= hasta ? L[i] : null; } return null; }
// v211 (Carlos: «que el pelotón haga globo cuando va lento y se estire cuando va rápido»): cuántos carriles y qué hueco con el de delante
// lento (< 30 km/h) → globo, hasta 9 en fondo; 30–36 → 5; 36–45 → 3; más de 45 o bajando rápido → dos filas. Subiendo, como mucho 3. Lo limita el ancho de la vía.
function formaPeloton(d, v){ const g = pendAplicada(d), an = typeof anchoEn === 'function' ? anchoEn(d) : 3; let n = v < 10 ? 4 : v < 12.5 ? 3 : 2;   /* v235 (Carlos: «aumentar las filas todo lo que permita la carretera»): el ancho manda, no la velocidad */
  if (g > 4) n = Math.min(n, 2); if (g < -3 && v > 11) n = 0.5; if (pendReal(d) < -4 && curvaDelante(d, 70)) n = 0;   // v214: bajando, en las curvas en fila de uno
  const tope = Math.max(0.5, Math.floor(Math.max(0, an - 0.6) / CARRIL)); n = Math.min(n, tope);
  const carriles = n >= 1 ? Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * CARRIL) : n > 0 ? [-CARRIL / 2, CARRIL / 2] : [0];
  return { n, carriles, hueco: (n >= 3 ? 1.0 : n >= 2 ? 1.3 : n >= 1 ? 1.7 : n > 0 ? 2.1 : 2.8) + 0.5 }; }   /* v235: «dar más espacio en las filas» */
// elegir carril (bots y tú): no meterse donde hay alguien al lado, no ir a chocar con uno más lento, y buscar una buena rueda
/* v233 (Carlos: «colocarse en el pelotón», con los botones internos de la bici): una fila a la izquierda o a la derecha; te quedas ahí 60 s (cada toque vuelve a contar), o hasta que no haya nadie cerca */
/* v235 (Carlos: «si voy fuera y quiero ir dentro le doy al botón que me lleva al centro y se cambia cuando encuentra un hueco; si veo un hueco delante igual tengo que apretar para ocuparlo»):
   el botón marca la fila a la que quieres ir (una más a cada toque); entras en cuanto a tu altura no hay nadie en esa fila; si el hueco está delante, aprietas y al llegar entras */
function colocarmeEnGrupo(s){ if (!sesion.corriendo || sesion.espect) return;
  if (!rivales.lista.some(r => r.tipo === 'bot')) { aviso3d('↔ Colocarte en el grupo: solo cuando ruedas con bots'); return; }
  /* 29-dic P174 (Carlos: «a veces me ponía en el centro, a veces en un lado… ¿una forma más fácil?»): en el pelotón, dos posiciones y nada te mueve de ellas: izquierdo = a cubierto (a rueda), derecho = por fuera (al viento, para adelantar).
     Sin nadie a menos de 25 m, los botones te mueven a un lado u otro de la carretera, como antes */
  if (rivales.lista.some(r => r.tipo === 'bot' && !r.llego && Math.abs(r.d - ruta.dist) < 25)) { const ya = carrera.posYo === (s > 0 ? 'fuera' : 'dentro') && !carrera.manual; carrera.posYo = s > 0 ? 'fuera' : 'dentro'; carrera.manual = null; carrera.tCarrilYo = 0; carrera.tSitio = 0; if (!ya) carrera.ladoYo = 0;
    aviso3d(s > 0 ? '💨 Por fuera: al viento, para adelantar' : '🛡 A cubierto: a rueda dentro del grupo', 2500); return; }
  const an = anchoEn(ruta.dist), lim = Math.max(0.5, an - 0.6), base = carrera.manual ? carrera.manual.lat : (carrera.yoLatObj ?? carrera.yoLat ?? 0);
  const lat = Math.max(-lim, Math.min(lim, Math.round((base + s * CARRIL) / CARRIL) * CARRIL)); carrera.manual = { lat, puesto: false, hasta: Infinity, tAviso: sesion.tTotal };
  const solo = !rivales.lista.some(r => r.tipo === 'bot' && !r.llego && Math.abs(r.d - ruta.dist) < 25);   /* 10-dic: escapado o descolgado, al momento */
  aviso3d((s > 0 ? '➡ ' : '⬅ ') + (solo ? 'Te pasas ' : 'Quieres ir ') + (Math.abs(lat) < 0.3 ? 'al centro' : (lat > 0 ? 'más a la derecha' : 'más a la izquierda')) + (solo ? '' : ': te metes en cuanto haya hueco'), 2500); }
/* 10-dic (Carlos: «no aguanta el muñeco en el centro del pelotón, se va de un lado a otro… tiene que guardar su lugar en el centro y si aprieto para pasar adelante
   tiene que salir a un lado, enfrentarse al viento y progresar por fuera»). Medido antes: a 150 W, 8 cambios de fila por minuto y 72 de 120 s fuera del grupo (rebufo medio 0,21).
   Dentro: una fila de los bots cercana al centro del grupo, con rueda delante, y ahí te quedas (sólo cambias si te ocupan el sitio). Apretando (más rápido que el grupo y con gente
   delante): sales por el lado más cercano, por fuera de la última fila, al viento. Sin nadie delante: en cabeza, al centro. */
/* 10-dic (Carlos: «los bots son más grandes que yo… debería ser al revés, parecer yo un pelín más grande»): medido, ellos 1,75 m de alto y tú 1,63. A 0,885 quedan un 5 % por debajo de ti */
/* 11-dic (Carlos: «ha quedado algo exagerado»): tú 1,63 m y ellos 1,60 (un 2 % por debajo, antes un 5 %) */
const ESC_RIVAL = 0.913;
/* 29-dic (Carlos: «comparando los ciclistas… igual tenemos mal la escala»): ese 0,913 era para el muñeco clásico. El cuerpo nuevo mide lo mismo que tú y salía un 8 % pequeño (1,52 m por 1,66): con 0,98 queda el 2 % por debajo que pediste */
const escRival = av => { try { return (av ? window.CICLISTA_REAL && CICLISTA_REAL.modo === 'nuevo' : rivalNuevo()) ? 0.98 : ESC_RIVAL; } catch (e) { return ESC_RIVAL; } };
/* 29-dic (Carlos: «que mi casco y el de Susana sean blancos y el del resto de otros colores, así siempre me encontraré»): el casco del rival sigue siendo el de su maillot, salvo que sea claro: entonces, uno vivo */
const CASCOS_VIVOS = [0xd62828, 0x1450c8, 0x0a8f4a, 0xf07a00, 0x7a1fa2, 0x15181c, 0xc2185b, 0x00838f];
const cascoRival = (col, n) => { const R = col >> 16 & 255, V = col >> 8 & 255, A = col & 255, mx = Math.max(R, V, A), mn = Math.min(R, V, A); return mx > 150 && mn > mx * 0.55 ? CASCOS_VIVOS[Math.abs(n | 0) % CASCOS_VIVOS.length] : col; };
function miCarril(bots, vYo, dt){ const yo = ruta.dist, lat = carrera.yoLat || 0, cur = carrera.yoLatObj ?? lat, an = anchoEn(yo), lim = Math.max(0.5, an - 0.6), cl = x => Math.max(-lim, Math.min(lim, x));
  carrera.tSitio = (carrera.tSitio || 0) - dt;
  const cerca = bots.filter(b => !b.llego && b.lat != null && Math.abs(b.d - yo) < 15); if (!cerca.length) { carrera.modoYo = 'solo'; return cur; }
  const lats = cerca.map(b => b.lat).sort((a, b) => a - b), lMin = lats[0], lMax = lats[lats.length - 1], centro = lats[lats.length >> 1];
  const vs = cerca.map(b => b.v || 0).sort((a, b) => a - b), vG = vs[vs.length >> 1], hayDelante = cerca.some(b => b.d - yo > 1.5);
  if (carrera.posYo === 'fuera') { if (!carrera.ladoYo) { let lado = lat >= centro ? 1 : -1; if ((lado > 0 && lMax + 1 > lim) || (lado < 0 && lMin - 1 < -lim)) lado = -lado; carrera.ladoYo = lado; }
    const L = cl(carrera.ladoYo > 0 ? lMax + 1.0 : lMin - 1.0); if (carrera.modoYo === 'fuera' && Math.abs(L - cur) < 0.5) return cur; carrera.modoYo = 'fuera'; return L; }
  if (!hayDelante) { carrera.modoYo = 'cabeza'; return cur; }   /* sin nadie delante sigues recto en tu fila */
  const filas = []; for (const l of lats) if (!filas.some(f => Math.abs(f - l) < 0.4)) filas.push(l);
  const ocupado = L => cerca.some(b => Math.abs(b.lat - L) < 0.55 && Math.abs(b.d - yo) < 1.6);
  const conRueda = cerca.some(b => Math.abs(b.lat - cur) < 0.7 && b.d - yo >= 1.5 && b.d - yo < 12 && (b.v || 0) > vYo - 0.5);   /* con una rueda delante que no estorba, no se cambia de fila */
  if (carrera.modoYo === 'dentro' && conRueda && !ocupado(cur)) { carrera.tSitio = 4; return cur; }
  if (carrera.modoYo === 'dentro' && carrera.tSitio > 0 && !ocupado(cur) && cur >= lMin - 0.3 && cur <= lMax + 0.3) return cur;
  let mejor = null; for (const L of filas) { let p = -Math.abs(L - centro) * 0.3 - Math.abs(L - cur) * 1.2 + (Math.abs(L - cur) < 0.6 ? 2.5 : 0);
    if (ocupado(L)) p -= 10; if (cerca.some(b => Math.abs(b.lat - L) < 0.55 && b.d - yo >= 1.6 && b.d - yo < 4)) p += 3;
    if (cerca.some(b => Math.abs(b.lat - L) < 0.55 && b.d - yo >= 1.6 && b.d - yo < 7 && (b.v || 0) < vYo - 0.4)) p -= 4;
    if (!mejor || p > mejor.p) mejor = { L, p }; }
  carrera.modoYo = 'dentro'; carrera.tSitio = 8; if (mejor && Math.abs(mejor.L - cur) < 0.6 && !ocupado(cur)) return cur + (mejor.L - cur) * 0.5;   /* tu misma fila, que se ha movido un poco: la sigues sin saltar */
  return cl(mejor ? mejor.L : cur); }
function elegirCarril(s, otros, quedarse){ let mejor = null; const actual = s.laneObj ?? s.lat ?? 0, F = formaPeloton(s.d, s.vGrupo || s.v || 8);
  for (const L of F.carriles) { let p = Math.abs(L - actual) < 0.1 ? (quedarse || 1.5) : 0;
    for (const o of otros) { if (o === s || o.lat == null || o.llego) continue; const gap = o.d - s.d, ol = o.lane != null && !o.grupeta ? o.lane : o.lat; if (Math.abs(o.lat - L) >= 0.55 && Math.abs(ol - L) >= 0.55) continue;   // donde está o adonde va
      if (gap > -1.5 && gap < 1.6) p -= 10;                                   // ocupado: alguien justo ahí
      else if (gap >= 1.6 && gap < 7 && (o.v || 0) < (s.v || 0) - 0.4) p -= 4;  // te lo comerías: mejor por otro lado
      else if (gap >= 1.6 && gap < 3.5) p += 2; }                            // buena rueda
    p -= Math.abs(L) * 0.2;   // un poco mejor dentro que fuera
    if (viento.kmh) p += 8 * rebufoEn(s.d, otros.filter(o => o !== s && o.lat != null && !o.llego), L);   // con viento, el carril con más abrigo (en diagonal si es de lado)
    if (!mejor || p > mejor.p) mejor = { L, p }; }
  return mejor.L; }
// grupeta en tres filas con huecos irregulares; cada 25–60 s alguien cambia de fila o sube un par de puestos
/* v233 (Carlos: «la grupeta va en 3 filas, podría ocupar más carretera»): 5 filas en carretera ancha, 4 en una media, 3 en carril bici o pista */
function colsGrupeta(an){ return an >= 4 ? [0, 1, -1, 2, -2, 3, -3] : an >= 3.5 ? [0, 1, -1, 2, -2] : an >= 2.5 ? [0.5, -0.5, 1.5, -1.5] : [0, 1, -1]; }   /* v235: en carretera, 7 filas (con coche cerca se cierra a su carril) */
function formarGrupeta(G, bots, dt){ const t = sesion.tTotal || 0, COLS = colsGrupeta(anchoEn(G.d)), CMAX = Math.max(...COLS);
  if (G.orden && G.nCols !== COLS.length) { G.orden.forEach((b, i) => { b.col = COLS[i % COLS.length]; b.cayendo = false; b.colFin = null; }); }   /* cambia el ancho: se reparten otra vez, y se mueven suave */
  G.nCols = COLS.length;
  if (!G.orden) { G.orden = bots.slice(); const az = mulberry(97); bots.forEach((b, i) => { b.col = COLS[i % COLS.length]; b.hueco = 2.3 + 1.2 * az() + (i % 4 === 3 ? 1.8 : 0); b.fase = az() * 6.28; b.fw = 0.12 + 0.3 * az(); b.amp = 0.04 + 0.1 * az(); b.vLat = 0.18 + 0.2 * az(); b.off = null; b.lat = null; b.lane = null; }); G.tCambio = t + 25; }
  // RELEVOS (20-nov): el de cabeza tira 25–60 s (menos en subida), se abre a una fila de fuera, se deja caer y se mete al final
  G.relevo = false; if (G.tRelevo == null) G.tRelevo = t + 30;
  if (G.pausaRelevos) G.tRelevo += dt;
  else if (t > G.tRelevo) { const g = pendAplicada(G.d); G.tRelevo = t + (g > 3 ? 25 : 40) + 20 * Math.random();
    const cab = G.orden.filter(b => !b.cayendo && b.off != null).sort((a, b) => a.off - b.off)[0] || G.orden[0];   // el que va más adelantado, sea de la fila que sea
    if (cab) { G.orden.splice(G.orden.indexOf(cab), 1); G.orden.push(cab);
      const n = c => G.orden.filter(b => (b.cayendo ? b.colFin : b.col) === c).length; cab.colFin = COLS.slice().sort((a, b) => n(a) - n(b))[0];
      cab.col = Math.random() < 0.5 ? -CMAX : CMAX; cab.cayendo = true; G.relevo = true; } }
  for (const b of G.orden) if (b.cayendo && b.off != null && b.offObj != null && Math.abs(b.off - b.offObj) < 0.6) { b.col = b.colFin; b.cayendo = false; }
  if (t > G.tCambio) { G.tCambio = t + 60 + 60 * Math.random(); const b = G.orden[Math.floor(Math.random() * G.orden.length)];
    if (Math.random() < 0.5) { const o = COLS.filter(c => c !== b.col); b.col = o[Math.floor(Math.random() * o.length)]; }
    else { const i = G.orden.indexOf(b); if (i > 0) { G.orden.splice(i, 1); G.orden.splice(Math.max(0, i - 2), 0, b); } }
    b.hueco = 2.3 + 1.2 * Math.random()   /* v233: una bici mide 1,7 m; v235: más estirado */ + (Math.random() < 0.3 ? 1.8 : 0); }
  const acum = {}; for (const c of COLS) acum[String(c)] = 0.4 * Math.abs(c);   /* en punta de flecha */
  for (const b of G.orden) { const k = String(b.col); if (acum[k] == null) acum[k] = 0.4 * Math.abs(b.col); const offObj = b.offObj = acum[k]; acum[k] += b.hueco;
    b.off = b.off == null ? offObj : b.off + (offObj - b.off) * Math.min(1, dt / 6);
    // 20-nov (Carlos: «sincronizados y muy mecánicos»): cada uno con su balanceo y su velocidad de cambio, gradual
    const latObj = b.col * CARRIL + b.amp * Math.sin(t * b.fw + b.fase);
    b.lat = b.lat == null ? latObj : moverLateral(b.lat, latObj, b.vLat, dt); } }
// paso lateral suave: como mucho vmax m/s, y frenando al llegar
function moverLateral(lat, obj, vmax, dt){ const d = obj - lat, v = Math.min(vmax, Math.abs(d) * 1.1); return lat + Math.sign(d) * Math.min(Math.abs(d), v * dt); }
// Carrera: bots alrededor de un nivel en w/kg, con carácter, reserva de fuerzas (W') y la costumbre de ir a rueda
const NOMBRES_BOT = ['Toño', 'Marta', 'Iker', 'Lucía', 'Nacho', 'Bea', 'Rubén', 'Elena', 'Javi', 'Nuria', 'Dani', 'Inés', 'Paco', 'Sara', 'Óscar', 'Carmen', 'Raúl', 'Alba', 'Sergio', 'Lola', 'Pablo', 'Irene', 'Jorge', 'Laura', 'Álvaro', 'Paula', 'Hugo', 'Marina', 'Diego', 'Rocío', 'Adrián', 'Celia', 'Mario', 'Julia', 'Víctor', 'Noelia', 'Gonzalo', 'Ana', 'Íñigo', 'Claudia', 'Luis', 'Sofía', 'Marcos', 'Teresa', 'Andrés', 'Pilar', 'Fermín', 'Lidia', 'Rafa', 'Carla', 'Quique', 'Eva', 'Unai', 'Maite', 'Alberto', 'Olga', 'Borja', 'Ainhoa', 'Chema', 'Silvia'];
const COLORES_BOT = ['#e5534b', '#57ab5a', '#539bf5', '#c69026', '#b083f0', '#39c5cf', '#e0823d', '#d65c9c', '#8ddb8c', '#f69d50', '#6cb6ff', '#dcbdfb', '#96d0ff', '#ff938a', '#7ee787', '#ffa198', '#a5d6ff', '#d2a8ff', '#ffdf5d', '#79c0ff'];
const PERFILES_BOT = { rodador: '🚂', escalador: '⛰', sprinter: '⚡' };
// Siete perfiles (página de Endurance Group): altura, peso, curva de potencia como × FTP en 5 s, 15 s, 30 s, 1 min y 4 min,
// fw = cuánto se separa su FTP en w/kg del nivel de la carrera, y clase = cómo corre (cuándo ataca y aprieta)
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
function arrancarMiReserva(){ miRes.wpMax = wPrimaYo(); miRes.wp = miRes.wpMax; miRes.vacia = false; miRes.reviento = false; }
/* 29-dic P181 (Carlos: tres apuntes en su reserva «que no son míos»… «que las pruebas no puedan escribir en mi reserva real»): sólo aprende con la bici de verdad.
   Con el aparato de pruebas, el pedaleo automático o sin bici, la reserva se ve y se gasta, pero no se guarda nada (el mismo candado que los tramos, SM5) */
const pedaleoReal = () => { try { const A = window.APARATOS; return !!(A && A.potenciaViva && A.potenciaViva() && !A.prueba && !(window.APARATO_PRUEBA && APARATO_PRUEBA.on) && !(window.AUTO_PEDAL && AUTO_PEDAL.on)); } catch(e) { return false; } };
function pasoMiReserva(dt){ if (!sesion.corriendo || sesion.pausa || !miRes.wpMax) return; const w = Date.now() - vivo.tW < 3000 ? vivo.w : 0;
  pasoReserva(miRes, w, FTP(), dt);
  if (!sesion.demo && !pedaleoReal()) { miRes.falsa = true; if (miRes.wp < -1400) miRes.wp = -1400; return; }
  if (miRes.falsa) { miRes.falsa = false; miRes.wp = Math.max(0, miRes.wp); }   /* lo gastado en la prueba no cuenta para aprender */
  if (miRes.wp < -1500 && !sesion.demo) {   // has hecho más de lo que el modelo creía posible: tu W′ era mayor
    const antes = miRes.wpMax; miRes.wpMax = Math.round(miRes.wpMax - miRes.wp); miRes.wp = 0; try { localStorage.setItem(CLAVE('simulador-wprima'), miRes.wpMax); } catch(e) {}
    apuntarReserva(antes, miRes.wpMax, (carreraConf().activa ? 'en carrera' : 'en salida') + (ruta.activa ? ' por ' + ruta.nombre : '') + ': seguiste apretando con la reserva a cero');
    if (Date.now() - (miRes.tDicho || 0) > 600000) { miRes.tDicho = Date.now(); narrar('media', 'Tu reserva era mayor de lo que creía: ahora ' + (miRes.wpMax / 1000).toFixed(1).replace('.', ',') + ' kJ. Así me gusta', 'wprima'); } }   /* 11-dic: lo decía 5 veces en 1 km; ahora como mucho una cada 10 min */ }
// ---- grupeta por zonas (20-nov, Carlos): eliges la zona, se pasa a W/kg con tu FTP y tu peso, y el grupo rueda a esos W/kg ----
const ZONAS = [{ n: 'Z1', min: 0, max: 0.55, pct: 0.50, txt: 'recuperación' }, { n: 'Z2', min: 0.56, max: 0.75, pct: 0.66, txt: 'resistencia' },
  { n: 'Z3', min: 0.76, max: 0.90, pct: 0.83, txt: 'tempo' }, { n: 'Z4', min: 0.91, max: 1.05, pct: 0.98, txt: 'umbral' }];
const zonaActual = () => ZONAS.find(z => z.n === carreraConf().zona) || ZONAS[1];
const wkgZona = z => { const ca = catDe(carreraConf().cat); return (ca ? ca.mid : FTP() / pesoCiclista()) * z.pct; };   // v346: la grupeta de una categoría rueda a la zona de SU nivel
// v231 (Carlos: «una opción para elegir yo los w/kg, subir o bajar a voluntad»): ritmo a mano; si no hay, el de la zona
const wkgGrupeta = () => { const c = carreraConf(); return c.wkgG || wkgZona(zonaActual()); }, wGrupeta = () => Math.round(wkgGrupeta() * pesoCiclista());
function ajustarWkgG(paso){ const c = carreraConf(); c.wkgG = Math.max(0.8, Math.min(4.5, Math.round((wkgGrupeta() + paso) * 10) / 10)); guardarCarrera(c);
  if (typeof sesion !== 'undefined' && sesion.corriendo) { aviso3d('🚴 Grupeta a ' + c.wkgG.toFixed(1).replace('.', ',') + ' W/kg · ' + wGrupeta() + ' W'); narrar('media', 'La grupeta pasa a ' + c.wkgG.toFixed(1).replace('.', ',') + ' vatios por kilo, ' + wGrupeta() + ' vatios', 'zona'); } }
function cambiarZona(paso){ const c = carreraConf(), i = Math.max(0, Math.min(ZONAS.length - 1, ZONAS.indexOf(zonaActual()) + paso)); if (ZONAS[i].n === c.zona) return;
  c.zona = ZONAS[i].n; guardarCarrera(c); const z = ZONAS[i], f1 = x => x.toFixed(1).replace('.', ',');
  aviso3d('Grupeta en ' + z.n + ' (' + z.txt + ') · ' + f1(wkgZona(z)) + ' W/kg'); narrar('media', 'La grupeta cambia a ' + z.n + ': ' + f1(wkgZona(z)) + ' vatios por kilo', 'zona'); }
function acabarTurno(txt){ carrera.turnoYo = 0; aviso3d('✔ ' + txt); narrar('media', txt, 'finTurno'); }
function pasarRelevo(){ if (carrera.turnoYo > 0) acabarTurno('Pasas el relevo: el siguiente tira');
  else if (carrera.rc && carrera.rc.yoT > 0) { carrera.rc.yoT = 0; carrera.rc.sig = 0; aviso3d('🔄 Pasas el relevo: el siguiente tira'); } }
/* 12-dic (Carlos: «en carrera deberían salir también con mi equipo o con rivales para consolidar la escapada… los rivales pueden colaborar si hay escapada y no llevan
   nadie delante, también pueden decidir ahorrar (aleatorio o por fuerzas)»): mantener 2 s el 1B izquierdo o Mayús+J. En tu grupo (3 o más contándote) os turnáis delante */
function grupoMio(bots){ return bots.filter(b => !b.llego && !(b.parado > 0) && Math.abs(b.d - ruta.dist) < 25); }
function alternarRelevosCarrera(){ const bots = rivales.lista.filter(r => r.tipo === 'bot');
  if (carrera.rc && carrera.rc.on) { carrera.rc.on = false; bots.forEach(b => { b.relT = 0; b.relC = null; }); aviso3d('🔄 Relevos: se acabó, cada uno a lo suyo'); narrar('media', 'Se acaban los relevos en tu grupo', 'relFin'); return; }
  const G = grupoMio(bots); if (G.length < 2) { aviso3d('🔄 Relevos: necesitas un grupo de 3 o más'); return; }
  const delanteEq = new Set(bots.filter(b => !b.llego && b.d - ruta.dist > 40).map(b => b.equipo)), escapada = bots.some(b => !b.llego && ruta.dist - b.d > 40) && delanteEq.size === 0;
  const si = [], ahorra = [], fuera = [];
  for (const b of G) { if (b.equipo === 2) { b.relC = 'si'; si.push(b); continue; }
    if (!escapada || delanteEq.has(b.equipo)) { b.relC = null; fuera.push(b); continue; }
    const justo = (b.fStam || 1) < 0.6 || b.wp < 0.4 * b.wpMax || (b.gl && b.gl.paj); if (justo || Math.random() < 0.25) { b.relC = 'ahorra'; ahorra.push(b); } else { b.relC = 'si'; si.push(b); } }
  if (!si.length) { aviso3d('🔄 Nadie quiere darte relevos' + (escapada ? '' : ': no vais escapados')); narrar('media', 'Pides relevos, pero nadie colabora' + (escapada ? (ahorra.length ? ': ' + ahorra.map(b => b.nombre).join(', ') + ' prefieren ahorrar' : '') : ': solo los dan los compañeros, o los rivales en una escapada'), 'relNadie'); G.forEach(b => b.relC = null); return; }
  carrera.rc = { on: true, ord: si.slice(), i: 0, sig: 3, yoT: 0 };
  aviso3d('🔄 Relevos: colaboran ' + si.length + (ahorra.length ? ' · ahorran ' + ahorra.length : ''));
  narrar('alta', '🔄 Relevos en tu grupo: ' + si.map(b => b.nombre + (b.equipo === 2 ? '' : ' (' + (b.sigla || '') + ')')).join(', ') + (si.length > 1 ? ' colaboran' : ' colabora') + (ahorra.length ? '; ' + ahorra.map(b => b.nombre).join(', ') + (ahorra.length > 1 ? ' prefieren' : ' prefiere') + ' ahorrar' : '') + (fuera.length && !escapada ? '. Los rivales no tiran: no vais escapados' : ''), 'relSi'); }
function pasoRelevosCarrera(bots, dt, grupos){ const R = carrera.rc;
  /* ayuda a la caza: si hay escapada delante y tu equipo tira (orden «Tirad»), otro equipo sin nadie delante puede unirse (como mucho dos) */
  { const T = carrera.tac; if (carrera.orden === 'tirad' && hayEquipo() && bots.some(b => b.equipo === 2 && b.tirad && !b.llego)) { const del = new Set(bots.filter(b => !b.llego && b.d - ruta.dist > 60).map(b => b.equipo));
      if (del.size && !del.has(2)) { carrera.ayudan = carrera.ayudan || new Set(); carrera.tAyuda = (carrera.tAyuda || 0) + dt;
        if (carrera.tAyuda > 20 && carrera.ayudan.size < 2) { carrera.tAyuda = 0; if (Math.random() < 0.35) { const cand = bots.filter(b => !b.llego && b.equipo !== 2 && !del.has(b.equipo) && !carrera.ayudan.has(b.equipo) && b.rol !== 'lider' && Math.abs(b.d - ruta.dist) < 60 && (b.fStam || 1) > 0.6).sort((p, q) => (q.rol === 'gregario') - (p.rol === 'gregario'));
            if (cand.length) { const eq = cand[Math.floor(Math.random() * cand.length)].equipo, los = cand.filter(b => b.equipo === eq).slice(0, 2); carrera.ayudan.add(eq); los.forEach(b => b.ayudaCaza = 120 + Math.random() * 120);
              const E = ((window.RECURSOS_SIM && RECURSOS_SIM.equipos) || []).find(x => +x.n === +eq) || {}; narrar('alta', '🤝 ' + (E.nombre || los[0].sigla || 'Otro equipo') + ' se une a tirar con España: ' + los.map(b => b.nombre).join(' y '), 'ayuda' + eq); } } } }
      else carrera.ayudan = null; } else carrera.ayudan = null; }
  if (!R || !R.on) return;
  const G = grupoMio(bots); R.ord = R.ord.filter(b => !b.llego && !(b.parado > 0) && Math.abs(b.d - ruta.dist) < 60 && b.relC === 'si');
  if (G.length < 2 || !R.ord.length) { R.on = false; bots.forEach(b => { b.relT = 0; b.relC = null; }); R.yoT = 0; aviso3d('🔄 Relevos: el grupo se ha roto'); narrar('media', 'Se rompe el grupo: se acaban los relevos', 'relRoto'); return; }
  if (R.yoT > 0) { R.yoT -= dt; if (R.yoT <= 0) { aviso3d('🔄 Relevo hecho: apártate, tira el siguiente'); R.sig = 0; } return; }
  if (R.ord.some(b => b.relT > 0)) return;
  R.sig -= dt; if (R.sig > 0) return;
  /* turno siguiente: los que colaboran por orden y, cada vuelta, tú */
  if (R.i >= R.ord.length) { R.i = 0; R.yoT = 20 + Math.round(Math.random() * 20); aviso3d('🔄 Te toca relevo: ' + R.yoT + ' s · J o toque en 1B izq. para pasar', 4000); narrar('alta', 'Te toca relevo: tira ' + R.yoT + ' segundos, o pasa el relevo', 'turnoYoC'); return; }
  const b = R.ord[R.i++]; b.relT = 20 + Math.random() * 15; R.sig = 2; }
function alternarRelevosYo(){ carrera.relevosYo = !carrera.relevosYo; if (!carrera.relevosYo && carrera.turnoYo > 0) carrera.turnoYo = 0;
  aviso3d(carrera.relevosYo ? '🔄 Relevos contigo: te tocará tirar de vez en cuando (J para pasar)' : '🔄 Relevos sin ti: solo ruedas a rueda'); }
function carreraConf(){ let c = null; try { c = JSON.parse(localStorage.getItem(CLAVE('simulador-carrera')) || 'null'); } catch(e) {}
  const nivel = miNivel();
  const r = Object.assign({ activa: false, n: 24, nivel: nivel || 2.2, tipo: 'carrera', ritmo: 1.8, zona: 'Z2' }, c || {});
  // v166 (Carlos, 22-nov): el nivel sigue a tu ficha (FTP / peso) salvo que lo hayas puesto a mano
  if (!r.nivelManual && nivel) r.nivel = nivel;
  // v346 (Carlos: «tenemos categorías para las carreras… podemos poner el nivel»): con una categoría elegida, los bots van al nivel medio de su franja
  const ca = catDe(r.cat); if (ca && !r.nivelManual) r.nivel = ca.mid;
  return r; }
const CATEGORIAS = [{ n: 6, t: 'Cicloturista', rango: '1,2–1,8', mid: 1.5, lo: 1.2, hi: 1.8 }, { n: 5, t: 'Amateur', rango: '1,8–2,2', mid: 2.0, lo: 1.8, hi: 2.2 }, { n: 4, t: 'Máster', rango: '2,2–2,6', mid: 2.4, lo: 2.2, hi: 2.6 },
  { n: 3, t: 'Élite', rango: '2,6–3,0', mid: 2.8, lo: 2.6, hi: 3.0 }, { n: 2, t: 'Continental', rango: '3,0–3,5', mid: 3.25, lo: 3.0, hi: 3.5 }, { n: 1, t: 'Pro', rango: '3,5–4,2', mid: 3.85, lo: 3.5, hi: 4.2 }];
/* 29-dic-2026 (Carlos: «quiero que el nivel de los rivales de una carrera dependa de la categoría, no de mi nivel exacto»): cada categoría tiene suelo (lo) y techo (hi) fijos en W/kg; tu categoría sale de tu FTP y tu peso
   del día, sin redondear; y los rivales se reparten por igual del suelo al techo (ver crearBotsFichas). Elegir otra categoría a mano en la salida sigue valiendo; el nivel a mano, como antes */
const catAuto = () => { const kg = pesoCiclista(); return kg ? divisionDe(FTP() / kg).n : null; };
const catCarrera = c => c.nivelManual ? null : catDe(c.cat || catAuto());
const catDe = n => n ? CATEGORIAS.find(x => String(x.n) === String(n)) || null : null;
function miNivel(){ const kg = pesoCiclista(); return kg ? Math.round(FTP() / kg * 10) / 10 : null; }
function guardarCarrera(c){ try { localStorage.setItem(CLAVE('simulador-carrera'), JSON.stringify(c)); } catch(e) {} }
// v150 (21-nov, Carlos): 60 corredores con ficha (recursos/bots.js), 12 selecciones con dorsales y papeles. Niveles estrechos para carreras igualadas:
// líder +3 %, outsider 0, gregario −3 % sobre el nivel elegido, talento ±1,5 % y forma del día ±1,5 %. Carrera corta (6) = tú + 5 al azar.
// v164 (Carlos: «los maillots podrían tener unas rayas, algún rasgo distintivo que no ocupara mucho»): franja de cada equipo con un segundo color de su bandera
const FRANJA_EQUIPO = { ESP: 0xffc400, ITA: 0xffffff, FRA: 0xe4002b, BEL: 0xffd400, NED: 0xffffff, COL: 0x1f3a93, GBR: 0xe4002b, GER: 0x111111, DEN: 0xffffff, SLO: 0xe4002b, USA: 0xffffff, AUS: 0x0b6e4f };
const SIGLA_PAIS = { 'Italia': 'ITA', 'España': 'ESP', 'Francia': 'FRA', 'Bélgica': 'BEL', 'Países Bajos': 'NED', 'Colombia': 'COL', 'Reino Unido': 'GBR', 'Alemania': 'GER', 'Dinamarca': 'DEN', 'Eslovenia': 'SLO', 'Australia': 'AUS', 'Estados Unidos': 'USA' };
const ROL_NIVEL = { lider: 0.015, outsider: 0, gregario: -0.015 } /* v217 (Carlos: «en 7 km de puerto han perdido 3:41… me parece mucha pérdida»): antes ±0,03 */, ROL_TXT = { lider: 'líder', outsider: 'outsider', gregario: 'gregario' };
const apellidoCorto = a => { const p = a.split(' '); return /^(van|de|der|den|del|da|di|le|la|mc)$/i.test(p[0]) && p[1] ? p[0] + ' ' + p[1] : p[0]; };
function crearBotsFichas(c){
  const FB = RECURSOS_SIM.fichasBots, azar = mulberry(Date.now() & 0xffffffff), n2 = x => x.toFixed(1).replace('.', ',');
  const titulares = FB.filter(f => !f.reserva); let elegidos;
  if (c.n <= 6) { const b = titulares.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } elegidos = b.slice(0, 5); }
  else { const porEq = Math.max(1, Math.min(5, Math.round(c.n / 12))); elegidos = [];
    for (const E of RECURSOS_SIM.equipos) { const m = titulares.filter(f => f.equipo === E.n).sort((a, b) => a.dorsal - b.dorsal); elegidos.push(...m.slice(0, E.pais === 'España' ? porEq - 1 : porEq)); } }
  { // v158 (Carlos): «el 21 es Susana con su avatar y los datos del actual dorsal 21; si corre Susana, yo soy el 22 con mi avatar y bici y los datos del 21»
    const f21 = FB.find(f => f.dorsal === 21), f22 = FB.find(f => f.dorsal === 22), esp = !!sesion.espect;
    const como = (f, u, dorsal) => Object.assign({}, f, { dorsal, avatar: u, nombre: USUARIOS[u].nombre, apellido: '', sexo: u === 'susana' ? 'M' : 'H', reserva: false });
    const sus = como(f21, 'susana', 21), car = como(esp ? f22 : f21, 'carlos', 22);
    if (esp) { elegidos = elegidos.filter(f => f.equipo !== 2 || f.dorsal > 22); if (c.n <= 6) elegidos = elegidos.filter(f => f.equipo !== 2).slice(0, 4);
      const porEq = c.n <= 6 ? 0 : Math.max(1, Math.min(5, Math.round(c.n / 12))); elegidos = [sus, car, ...elegidos.filter(f => f.equipo === 2).slice(0, Math.max(0, porEq - 2)), ...elegidos.filter(f => f.equipo !== 2)]; }
    else elegidos = elegidos.map(f => f.dorsal !== 21 ? f : USUARIO === 'susana' ? car : sus); }
  /* 29-dic P173 (Carlos: «eran todos los americanos los que iban primero… un líder de equipo, un outsider que pueda ganar, y el resto gregarios con más o menos categoría»): el nivel se reparte POR EQUIPOS dentro del
     margen de la categoría. Cada selección lleva un líder y un outsider en la parte alta, y sus gregarios escalonados debajo (uno bueno, uno medio, uno flojo). Quién manda entre los líderes cambia en cada carrera */
  const CA = catCarrera(c), NIV = new Map(); { const EQ = new Map(); for (const f of elegidos) { if (sesion.espect && f.avatar === USUARIO) continue; (EQ.get(f.equipo) || EQ.set(f.equipo, []).get(f.equipo)).push(f); }
    const papel = new Map(), nota = f => f.talento * 12 + (PERFILES[f.tipo].fw - 1) * 1.5 + (azar() - 0.5) * 0.7, alta = [], baja = [];
    for (const m of EQ.values()) { const lid = m.find(f => f.rol === 'lider'), ot = m.filter(f => f !== lid).map(f => [(f.avatar ? 9 : f.rol === 'outsider' ? 1 : 0) + nota(f) * 0.5, f]).sort((p, q) => q[0] - p[0]).map(p => p[1]); if (lid) { papel.set(lid, 'lider'); alta.push([0.86 + nota(lid) * 0.22, lid]); }
      if (ot.length) { const o = ot.shift(); papel.set(o, 'outsider'); alta.push([0.76 + nota(o) * 0.3, o]); }
      ot.map(f => [nota(f), f]).sort((p, q) => q[0] - p[0]).forEach(([, f], k) => { papel.set(f, 'gregario'); baja.push([0.58 - (ot.length > 1 ? k / (ot.length - 1) : 0.5) * 0.46 + (azar() - 0.5) * 0.16, f]); }); }
    if (c.n > 6) elegidos = elegidos.map(f => { if (!papel.has(f) || papel.get(f) === f.rol) return f; const g = Object.assign({}, f, { rol: papel.get(f) }); for (const L of [alta, baja]) for (const p of L) if (p[1] === f) p[1] = g; return g; });
    if (CA) { const o = [...alta, ...baja].sort((p, q) => p[0] - q[0]); o.forEach(([, f], k) => NIV.set(f, CA.lo + (CA.hi - CA.lo) * (k + 0.5) / o.length)); } }
  /* la parrilla se llena en este orden, de atrás adelante: antes iba por número de equipo y Estados Unidos (el 12) salía siempre en cabeza. Ahora, mezclados, con los líderes algo más adelante */
  if (c.n > 6) elegidos = elegidos.map(f => [azar() + (f.rol === 'lider' ? 0.35 : f.rol === 'outsider' ? 0.15 : 0), f]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  return elegidos.map((f, i) => { const P = PERFILES[f.tipo], yoMismo = sesion.espect && f.avatar === USUARIO, kg = yoMismo ? (pesoCiclista() || f.peso) : f.peso, fw = 1 + (P.fw - 1) * 0.3;   // v217: antes 0,5 · 10-dic (Carlos: «ver una carrera: el muñeco corre solo con sus características de jefe de equipo»): tu muñeco, con tu peso y tu FTP
    const ftp = yoMismo && FTP() ? FTP() : NIV.has(f) ? NIV.get(f) * kg : c.nivel * kg * (1 + (ROL_NIVEL[f.rol] || 0) + f.talento) * fw, wpMax = Math.round(1.15 * ftp * Math.max((P.c[3] - 1) * 60, (P.c[4] - 1) * 240));
    return { tipo: 'bot', ficha: f, dorsal: f.dorsal, equipo: f.equipo, pais: f.pais, bandera: f.bandera, sigla: SIGLA_PAIS[f.pais] || '', rol: f.rol, agresividad: f.agresividad, fondo: f.fondo, punta: f.punta,
      nombre: f.apellido ? f.nombre + ' ' + apellidoCorto(f.apellido) : f.nombre, avatar: f.avatar || null, color: f.color, tipoP: f.tipo, perfil: P.clase, ico: P.ico, kg, q: (() => { const T = f.avatar && USUARIOS[f.avatar] ? tipoDe(f.avatar) : null; return { m: kg + 8 + (T ? T.kg - TIPOS_BICI.polivalente.kg : 0), cda: cdaDe(f.altura / 100, kg) * (T ? T.aire : 1) }; })(),   /* v377: Carlos y Susana llevan el peso y el aire de su bici */
      ftp, forma: (v => CA && NIV.has(f) ? Math.max(CA.lo * kg / ftp, Math.min(CA.hi * kg / ftp, v)) : v)(1 + (azar() - 0.5) * 0.03) /* la forma del día no saca a nadie de su categoría */, stam: 1, fStam: 1, bajador: bajadorDe(f), wpMax, wp: wpMax, esf: 0, lane: ((i % 3) - 1) * 0.9, lat: ((i % 3) - 1) * 0.9, ataque: 0, d: 0, v: 0, w: 0, grupeta: false, mont: 0, regu: 0,
      sub: (SIGLA_PAIS[f.pais] || '') + ' ' + f.dorsal + ' · ' + ROL_TXT[f.rol] + ' · ' + P.ico + ' ' + P.nom + ' · ' + Math.round(kg) + ' kg · ' + n2(ftp / kg) + ' w/kg' + (bajadorDe(f) >= 1.08 ? ' · ⬇️ buen bajador' : bajadorDe(f) < 0.9 ? ' · ⬇️ mal bajador' : '') }; }); }
// v214 (Carlos: «bajadas con buenos y malos bajadores, no muchos malos»): habilidad bajando, fija para cada corredor (por su dorsal)
function bajadorDe(f){ let h = (f.dorsal * 2654435761) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; const u = (h % 10000) / 10000, v = ((h >>> 7) % 1000) / 1000;
  return u < 0.10 ? 0.82 + 0.08 * v : u < 0.30 ? 1.08 + 0.07 * v : 0.95 + 0.10 * v; }
function crearBots(){ let c = carreraConf();
  /* v388 (Carlos: «el recorrido libre debe ser solo, sin grupeta… como mucho acompañarse de 6 bots con el mismo ritmo que yo»): en libre, solo los acompañantes elegidos (0 por defecto) */
  const enLibre = libreSinCarrera(); if (enLibre) { const n = libreCompa(); if (!n) return []; c = Object.assign({}, c, { tipo: 'grupeta', n }); } else if (!c.activa) return [];
  if (c.tipo !== 'grupeta' && window.RECURSOS_SIM && RECURSOS_SIM.fichasBots) return crearBotsFichas(c);
  const kgYo = pesoCiclista(), azar = mulberry(Date.now() & 0xffffffff), bots = [], tipos = Object.keys(PERFILES);
  const grupeta = c.tipo === 'grupeta', n2 = x => x.toFixed(1).replace('.', ',');
  for (let i = 0; i < c.n; i++) { const tipoP = grupeta ? 'todoterreno' : tipos[i % tipos.length], P = PERFILES[tipoP], kg = grupeta ? kgYo : P.kg + (azar() - 0.5) * 8;
    const f = grupeta ? 1 : P.fw * (0.92 + 0.16 * (i + azar()) / c.n), ftp = grupeta ? c.ritmo * kg / 0.75 : c.nivel * f * kg;
    const wpMax = Math.round(1.15 * ftp * Math.max((P.c[3] - 1) * 60, (P.c[4] - 1) * 240));
    bots.push({ tipo: 'bot', nombre: NOMBRES_BOT[i % NOMBRES_BOT.length], color: i < COLORES_BOT.length ? COLORES_BOT[i] : '#' + new THREE.Color(COLORES_BOT[i % COLORES_BOT.length]).offsetHSL(0.04 * Math.floor(i / COLORES_BOT.length), 0, -0.08 * Math.floor(i / COLORES_BOT.length)).getHexString(), tipoP, perfil: P.clase, ico: P.ico, kg, q: { m: kg + 8, cda: cdaDe(P.h, kg) },
      ftp, forma: grupeta ? 1 : 0.96 + 0.08 * azar(), wpMax, wp: wpMax, esf: 0, lane: grupeta ? null : ((i % 3) - 1) * 0.9, lat: grupeta ? null : ((i % 3) - 1) * 0.9, ataque: 0, d: 0, v: 0, w: 0, grupeta, mont: 0, regu: 0,
      acomp: enLibre, sub: enLibre ? 'te acompaña a tu ritmo' : grupeta ? 'grupeta en ' + (c.zona || 'Z2') : P.ico + ' ' + P.nom + ' · ' + Math.round(kg) + ' kg · ' + n2(ftp / kg) + ' w/kg' }); }
  return bots; }
function mulberry(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// v151 · la pizarra de la carrera (fase 2, Carlos 21-nov): cada 2 s decide fugas, ventaja permitida, quién tira y cuándo se caza.
// Con Carlos en la fuga la caza NO está calculada: el pelotón persigue con los gregarios que le quedan, y sus vatios deciden.
function tacticaCarrera(bots, dt){
  const T = carrera.tac || (carrera.tac = { t: 2, m: 1, dCaza: null, relaja: 0, habiaFuga: false, pel: new Set(), tNarr: 0, gapAnt: null, tGap: 0, sinRelevo: 0, frus: 0, ventajas: [] });
  for (const b of bots) if (T.pel.has(b) && b.vGrupo) b.vGrupo = pendAplicada(b.d) > 2.5 ? b.vGrupo * Math.min(T.m, 1.02) : Math.max(b.vGrupo * T.m, T.vCaza || 0);   // v162: persiguiendo, el pelotón va a la velocidad de caza; subiendo, a su ritmo   // el ritmo del pelotón según la pizarra (cada paso)
  pasoIncidentes(bots, dt);
  T.t += dt; if (T.t < 2) return; T.t = 0; pintarOrdenes();
  const vYo = Math.max(0, velocidadRuta() || 0), yo = { yo: true, d: ruta.dist, v: vYo };
  const todos = [...(sesion.espect ? [] : [yo]), ...bots.filter(b => !b.llego)].sort((a, b) => b.d - a.d), G = [];
  for (const x of todos) { const g = G[G.length - 1]; if (g && g[g.length - 1].d - x.d <= 25) g.push(x); else G.push([x]); }
  if (!G.length) return;   // v163: ya han llegado todos
  const ip = G.reduce((a, g, k) => g.length > G[a].length ? k : a, 0), pel = G[ip], delante = G.slice(0, ip).flat(), yoFuga = delante.some(x => x.yo);
  const vPel = Math.max(3, pel.reduce((s, x) => s + (x.v || 0), 0) / pel.length), fr = Math.min(1, pel[0].d / Math.max(1, dMeta())), resta = dMeta() - pel[0].d;
  const gapS = delante.length ? (delante[delante.length - 1].d - pel[0].d) / vPel : 0, eqFuga = new Set(delante.filter(x => !x.yo).map(x => x.equipo)); if (yoFuga) eqFuga.add(2);
  { const antes = T.pel || new Set(); T.pel = new Set(pel.filter(x => !x.yo));   // v214: el mal bajador que se descuelga bajando
    for (const b of antes) if (!T.pel.has(b) && !b.llego && (b.bajador || 1) < 0.9 && pendReal(b.d) < -4 && !b.avBaj && (b.rol === 'lider' || Math.abs(b.d - ruta.dist) < 400 || b.equipo === 2)) { b.avBaj = true; narrar('media', '⬇️ ' + b.nombre + ' pierde terreno en la bajada: no es buen bajador', 'baj' + b.dorsal); } }
  // v216 (arreglo 13: «bots flojos en la Fuenfría»): subiendo, si alguien se va del pelotón (tú o un bot) a menos de 120 m,
  // los del pelotón que tienen fuerza para ese ritmo cogen su rueda (como mucho 6); el resto sigue a su ritmo → selección de verdad
  if ((pendReal(pel[0].d) + pendReal(pel[0].d + 200) + pendReal(pel[0].d + 400)) / 3 > 4 && resta > 300) { const cab = G[0] === pel ? null : G[0]; T.ruedaT = Math.max(0, (T.ruedaT || 0) - 2);
    if (cab && cab.length <= 6 && !T.ruedaT && cab.some(x => x.yo || x.rol === 'lider')) { const lider = cab[cab.length - 1], gapM = lider.d - pel[0].d;
      if (gapM > 4 && gapM < 120) { const wkg = x => x.yo ? (vivo.w || 0) / Math.max(45, pesoUsuario() || pesoBiciKg || 80) : (x.w || 0) / x.kg, req = Math.max(...cab.map(wkg));
        const yaVan = rivales.lista.filter(b => b.rueda > 0).length;
        const pueden = pel.filter(b => !b.yo && !(b.rueda > 0) && !b.tren && !b.tirad && !conOrden(b) && b.wp > 0.35 * b.wpMax && b.ftp * b.forma * (b.fStam || 1) / b.kg * (b.perfil === 'escalador' ? 1.08 : 1.02) >= req * 0.97)
          .sort((a, b) => b.ftp * b.forma * (b.fStam || 1) / b.kg - a.ftp * a.forma * (a.fStam || 1) / a.kg).slice(0, Math.max(0, 4 - yaVan));
        pueden.forEach(b => { if (Math.random() < (b.rol === 'lider' ? 0.9 : b.perfil === 'escalador' ? 0.7 : 0.45)) { b.rueda = 60; b.ruedaDe = lider; } });
        T.ruedaT = 6; } } }
  // v217: «Esperadme» se acaba sola cuando vuelves al grupo grande (y ya no estás parado)
  if (carrera.orden === 'esperadme' && !sesion.espect) { carrera.tEspera = (carrera.tEspera || 0) + 2; const mioG = G.find(g => g.some(x => x.yo));
    if (!sesion.incid && carrera.tEspera > 30 && mioG === pel) { rivales.lista.forEach(b => { if (b.equipo === 2) b.espera = false; }); carrera.orden = null; carrera.esperaAuto = false; pintarOrdenes();
      narrar('media', '👍 Ya estás en el grupo: los tuyos vuelven a su sitio', 'finEspera'); } }
  // v214: viento de lado fuerte en un tramo largo → el equipo mejor colocado (con líder) pone a sus gregarios y rodadores a tirar: abanico
  if (viento.kmh && pel.length >= 10 && resta > 5000 && pel[0].d > 3000) { const A = abanicoEn(pel[0].d), A2 = abanicoEn(pel[0].d + 800); T.abT = Math.max(0, (T.abT || 0) - 2);
    if (A.c > 0.6 && A2.c > 0.5 && !T.abT) { const cab = pel.filter(x => !x.yo).slice(0, A.K), cuenta = {}; cab.forEach(x => cuenta[x.equipo] = (cuenta[x.equipo] || 0) + 1);
      const puede = e => pel.filter(x => !x.yo && x.equipo === e && x.rol !== 'lider' && !conOrden(x) && (x.fStam || 1) > 0.6 && x.wp > 0.5 * x.wpMax).sort((a, b) => ((b.rol === 'gregario') + (b.perfil === 'rodador')) - ((a.rol === 'gregario') + (a.perfil === 'rodador')));
      const eq = [...new Set(pel.filter(x => !x.yo && x.rol === 'lider').map(x => x.equipo))].filter(e => puede(e).length >= 2).sort((a, b) => (cuenta[b] || 0) - (cuenta[a] || 0) || puede(b).length - puede(a).length)[0];
      const tiran = eq == null ? [] : puede(eq).slice(0, 4);
      if (tiran.length >= 2 && Math.random() < 0.7) { T.abT = 240; tiran.forEach(x => x.abanico = 90 + Math.random() * 60); const E = ((window.RECURSOS_SIM && RECURSOS_SIM.equipos) || []).find(x => +x.n === +eq) || {};
        narrar('alta', '🌬️ ¡Abanico! ' + (E.nombre ? E.nombre : 'Un equipo') + ' pone a ' + tiran.length + ' a tirar con el viento de lado: solo caben ' + A.K + ' en diagonal y el pelotón se va a partir', 'abanicoT'); }
      else T.abT = 60; } }
  const enPel = pel.filter(x => !x.yo), cz = enPel.filter(b => b.rol === 'gregario' && (b.fStam || 1) > 0.55 && !eqFuga.has(b.equipo)).sort((a, b) => (b.stam || 1) - (a.stam || 1));
  bots.forEach(b => b.tirando = false);
  // cazada: parón de 10 s (el pelotón se relaja) y, en ese momento, el contraataque tiene el doble de opciones
  const huboGap = T.maxGap || 0;
  if (T.habiaFuga && (!delante.length || gapS < 4)) { T.habiaFuga = false; T.dCaza = null; T.relaja = 10; T.contra = (T.maxGap || 0) >= 30 ? 1 : 0; T.maxGap = 0; T.sinRelevo = 0; T.frus = 0; T.espera = 240;
    if (huboGap >= 15) narrar('alta', yoFuga ? 'Os han cazado' : 'Fin de la fuga: el pelotón la caza', 'caza'); }
  // lanzar la fuga: outsiders en la primera mitad, de equipos que no tengan ya a nadie delante
  const sinNeutra = !neutralizada();
  const lanzar = (prob, cuantos) => { const cand = enPel.filter(b => (b.rol === 'outsider' || (T.relaja > 0 && b.rol === 'lider' && fr > 0.5)) && b.wp > (T.relaja > 0 ? 0.5 : 0.8) * b.wpMax && (b.fStam || 1) > 0.9 && !eqFuga.has(b.equipo) && !(b.ataque > 0));
    if (!cand.length || Math.random() > prob) return; const sale = [];
    for (let k = 0; k < cuantos && cand.length; k++) { const tot = cand.reduce((s2, b) => s2 + (b.agresividad || 0.4), 0); let r = Math.random() * tot, i = 0; while (i < cand.length - 1 && (r -= (cand[i].agresividad || 0.4)) > 0) i++;
      const b = cand.splice(i, 1)[0]; b.ataque = (T.relaja > 0 ? 25 : 40) + Math.random() * 30; sale.push(b); eqFuga.add(b.equipo); for (let q = cand.length - 1; q >= 0; q--) if (cand[q].equipo === b.equipo) cand.splice(q, 1); }
    if (sale.length && Math.abs(sale[0].d - ruta.dist) < 3000) narrar('alta', (T.relaja > 0 ? '¡Contraataque! ' : '¡Ataque! ') + sale.map(b => b.dorsal + ' ' + b.nombre + ' (' + (b.sigla || '') + ')').join(', ') + (sale.length > 1 ? ' saltan del pelotón' : ' salta del pelotón'), 'fugaSale'); };
  T.espera = Math.max(0, (T.espera || 0) - 2);
  if (sinNeutra && T.relaja > 0 && T.contra > 0 && fr < 0.92) { const n0 = enPel.filter(b => b.ataque > 0).length; lanzar(0.35, 1 + (Math.random() < 0.4 ? 1 : 0)); if (enPel.filter(b => b.ataque > 0).length > n0) T.contra = 0; }
  else if (sinNeutra && !T.espera && fr > 0.02 && fr < 0.45 && !delante.some(x => !x.yo && (x.ataque > 0)) && (!delante.length || (delante.length < 4 && gapS < 25))) {
    const n0 = enPel.filter(b => b.ataque > 0).length; lanzar(delante.length ? 0.02 : (fr < 0.15 ? 0.03 : 0.012), Math.random() < 0.5 ? 1 : 2); if (enPel.filter(b => b.ataque > 0).length > n0) T.espera = 90; }
  // ritmo del pelotón
  let m = 1; T.vCaza = 0;
  if (delante.length && (gapS > 8 || (T.habiaFuga && gapS > 4))) {
    T.maxGap = Math.max(T.maxGap || 0, gapS);
    if (!T.habiaFuga) { T.habiaFuga = true; T.dCaza = Math.random() < 0.2 ? Infinity : dMeta() - Math.min(15000, dMeta() * (0.06 + Math.random() * 0.14)); T.gapAnt = null; }
    const gapPerm = Math.min(240, Math.max(30, dMeta() / 1000 * 3)) * (0.3 + 0.7 * Math.min(1, Math.max(0, (resta / dMeta() - 0.15) / 0.6)));   // proporcional a la carrera
    // v162 (Carlos: «mi muñeco tiene mucha superioridad, se ha escapado al 97 % de FTP»): a ti te vigilan; te dejan la mitad de ventaja y, pasada, persiguen de verdad (hasta +10 %)
    const aquiYo = yoFuga || (sesion.espect && delante.some(x => x.avatar));
    if (aquiYo) { const perm = gapPerm * 0.5, queda = Math.max(2000, (T.dCaza === Infinity ? dMeta() : T.dCaza) - pel[0].d), tLeft = Math.max(60, queda / vPel);
      m = gapS < perm * 0.6 ? 1 : Math.min(1.10, Math.max(1.02, 1 + 1.6 * gapS / tLeft + (gapS > perm ? 0.03 : 0))); if (cz.length < 2) m = Math.min(m, 1.05); }
    else if (T.dCaza === Infinity) m = gapS > gapPerm ? 1.04 : 0.95;
    else { const queda = T.dCaza - pel[0].d, tLeft = Math.max(60, queda / vPel); m = (gapS < gapPerm && pel[0].d < 0.55 * T.dCaza) ? 0.95 : Math.min(1.08, Math.max(0.97, 1 + gapS / tLeft)); }
    if (!aquiYo) { if (!cz.length) m = Math.min(m, 1.0); else if (cz.length === 1) m = Math.min(m, 1.03); }
    if (m > 1) cz.slice(0, aquiYo ? 4 : 2).forEach(b => b.tirando = true);
    // v162: velocidad de caza = la de la fuga más lo que haga falta para cerrar el hueco (antes solo tiraban fuerte a menos de 300 m)
    { const vEsc = delante.reduce((s2, x) => s2 + (x.v || vPel), 0) / delante.length; T.vCaza = m > 1 ? vEsc * Math.min(1.10, Math.max(1.02, m)) : 0; }
    // lo que ves: ventaja, quién tira y, si vas escapado, a qué ritmo os recortan
    T.tGap += 2; if (T.tGap >= 60 && T.maxGap >= 15) { T.tGap = 0; const eqs = [...new Set(cz.slice(0, 2).map(b => b.sigla || b.pais))].join(' y ');
      /* v252 (Carlos: «dice ventaja de 13:53… no cuadran las diferencias»): el narrador dividía los metros de hueco por la velocidad del pelotón en ese momento
         (subiendo a 10 km/h salía el triple); ahora dice el tiempo real, el mismo de la clasificación: cuánto hace que pasó la fuga por donde va el pelotón */
      let gapR = null; try { const ult = yoFuga ? (clasificacion().find(c => c.yo) || delante[delante.length - 1]) : delante[delante.length - 1]; gapR = difTiempo(pel[0], ult); } catch(e) {}   /* v400f (Carlos: «me dan ventajas de 11 s y llevo 1:53»): si vas escapado, TU ventaja, no la del último que va por delante del pelotón */ if (gapR == null || !isFinite(gapR)) gapR = gapS;
      let txt = (yoFuga ? 'Vuestra ventaja: ' : 'La fuga tiene ') + hms(gapR) + (m > 1 && eqs ? ' · tiran ' + eqs : ' · el pelotón la deja ir');
      if (yoFuga && T.gapAnt != null) { const r = (gapR - T.gapAnt) / 60; if (r < -0.05) { const km = gapS / -r * vPel / 1000; txt += km < resta / 1000 ? ' · a este ritmo os cogen a ' + Math.max(0, (resta / 1000 - km)).toFixed(0) + ' km de meta' : ' · a este ritmo llegáis'; } else txt += ' · la ventaja aguanta'; }
      T.gapAnt = gapR; narrar('media', txt, 'ventaja'); aviso3d('⏱ ' + txt, 5000); }
  } else if (!delante.length) T.gapAnt = null;
  if (T.relaja > 0) { T.relaja -= 2; m = Math.min(m, 0.93); }
  // v153 · finales
  const FN = carrera.final || { tipo: 'llano', dPie: dMeta() - 3000 };
  if (FN.tipo === 'llano' && resta < 3000 && !yoFuga) {
    m = Math.max(m, resta < 1500 ? 1.07 : 1.04);
    if (!T.trenes) { T.trenes = [];   // los dos equipos con mejor esprínter en el pelotón forman tren
      const sp = enPel.filter(b => b.perfil === 'sprinter' && b.rol !== 'gregario').sort((a, b) => curvaPot(b, 15) / b.kg - curvaPot(a, 15) / a.kg);
      for (const s of sp) { if (T.trenes.length >= 2 || T.trenes.some(t => t.eq === s.equipo)) continue; const mi = enPel.filter(b => b.equipo === s.equipo && b !== s); mi.forEach(b => b.tren = true); s.lanzado = true; T.trenes.push({ eq: s.equipo, sp: s });
        if (Math.abs(s.d - ruta.dist) < 3000) narrar('alta', '🚂 Tren de ' + (s.sigla || s.pais) + (mi.length ? ' (' + mi.length + ' delante)' : '') + ' para ' + s.nombre, 'tren' + s.equipo); } }
    if (resta < 1000 && !T.secoHecho && Math.random() < 0.25) { const p = enPel.filter(b => (b.perfil === 'escalador' || b.tipoP === 'puncheur' || b.tipoP === 'rodador') && b.wp > 0.6 * b.wpMax && !b.tren)[0];
      if (p) { T.secoHecho = true; p.ataque = 20; if (Math.abs(p.d - ruta.dist) < 2000) narrar('alta', '💥 Ataque seco de ' + p.nombre + ' (' + (p.sigla || '') + ') en el último kilómetro', 'seco'); } } }
  if (FN.tipo === 'subida' && !yoFuga) { const aPie = FN.dPie - pel[0].d;
    // farol: 8–15 km antes del pie, un gregario de un equipo con líder ataca 20–30 s para que los demás gasten
    if (!T.farol && aPie < 15000 && aPie > 8000 && Math.random() < 0.03) { const f = enPel.filter(b => b.rol === 'gregario' && b.wp > 0.8 * b.wpMax && enPel.some(o => o.equipo === b.equipo && o.rol === 'lider'))[0];
      if (f) { T.farol = 30; f.ataque = 20 + Math.random() * 10; if (Math.abs(f.d - ruta.dist) < 3000) narrar('alta', '🎭 Farol de ' + f.nombre + ' (' + (f.sigla || '') + '): obliga a los demás a gastar', 'farol'); } }
    if (T.farol > 0) { T.farol -= 2; m = Math.max(m, 1.04); }
    // en la subida final: tren del equipo con mejor escalador y ataque de los líderes entre 4 y 2 km
    if (aPie <= 0) { if (!T.trenSub) { const lid = enPel.filter(b => b.rol === 'lider').sort((a, b) => b.ftp * b.forma * (b.fStam || 1) / b.kg - a.ftp * a.forma * (a.fStam || 1) / a.kg)[0];
        if (lid) { T.trenSub = lid.equipo; enPel.filter(b => b.equipo === lid.equipo && b !== lid && b.rol === 'gregario').forEach(b => b.tren = true);
          if (Math.abs(lid.d - ruta.dist) < 3000) narrar('alta', '🚂 ' + (lid.sigla || lid.pais) + ' pone el tren en ' + (FN.nombre || 'la subida final') + ' para ' + lid.nombre, 'trenSub'); } }
      m = Math.max(m, 1.03);
      for (const l of enPel.filter(b => b.rol === 'lider' && !b.atacoFinal)) { if (l.dAtk == null) l.dAtk = 2000 + Math.random() * 2000;
        if (resta < l.dAtk && l.wp > 0.55 * l.wpMax && (l.fStam || 1) > 0.8) { l.atacoFinal = true; l.ataque = 40 + Math.random() * 30;
          if (Math.abs(l.d - ruta.dist) < 2000) narrar('alta', '⛰ ¡Ataca ' + l.nombre + ' (' + (l.sigla || '') + ')! Quedan ' + (resta / 1000).toFixed(1).replace('.', ',') + ' km', 'atk' + l.dorsal);
          for (const o of enPel.filter(x => x.rol === 'lider' && x !== l && !(x.ataque > 0))) if (Math.random() < 0.5 && o.wp > 0.4 * o.wpMax) { o.ataque = 25 + Math.random() * 20; o.atacoFinal = true; } } } } }
  if (FN.tipo === 'repecho' && !yoFuga && pel[0].d >= FN.dPie - 50 && !T.repechoHecho) { T.repechoHecho = true;
    const pu = enPel.filter(b => (b.tipoP === 'puncheur' || b.tipoP === 'puncheurL') && b.wp > 0.5 * b.wpMax);
    pu.forEach(b => { if (Math.random() < 0.7) b.ataque = 25 + Math.random() * 20; }); if (pu.length && Math.abs(pel[0].d - ruta.dist) < 2000) narrar('alta', '💥 Los puncheurs atacan en el repecho final', 'repFinal'); }
  T.m = m;
  // chuparruedas: si vas en la fuga y no das relevos, los demás se hartan: dejan de tirar o te atacan para descolgarte
  if (yoFuga) { const mio = G.find(g => g.some(x => x.yo)), otros = mio.filter(x => !x.yo && x.equipo !== 2);   // v217: los de tu equipo no te piden relevos (te están esperando o ayudando)
    if (otros.length) { const cab = mio[0].yo || mio[0].equipo === 2; if (cab) { T.sinRelevo = Math.max(0, T.sinRelevo - 6); if (T.sinRelevo === 0) T.frus = Math.max(0, T.frus - 2); } else T.sinRelevo += 2;
      if (T.sinRelevo > 60) { T.frus += 2; if (T.frus === 2) narrar('alta', 'Tus compañeros de fuga se quejan: no das relevos', 'chupa');
        if (T.frus >= 20) { T.frus = 0; T.sinRelevo = 30; const fuerte = otros.filter(b => b.wp > 0.5 * b.wpMax).sort((a, b) => b.wp - a.wp)[0];
          if (fuerte && Math.random() < 0.6) { fuerte.ataque = 25; narrar('alta', fuerte.nombre + ' te ataca para descolgarte', 'chupaAt'); } else { otros.forEach(b => b.noTira = 40); narrar('alta', 'La fuga se para: nadie tira si tú no tiras', 'chupaPara'); } } } } }
}
// v154 · fase 4 (Carlos): órdenes a tu equipo (España). 7 Venid conmigo · 8 Tirad · 9 Esperadme · B Tren · X Libres
const ORDEN_TXT = { venid: '🚀 Venid conmigo: los outsiders saltan contigo', tirad: '💪 Tirad: los gregarios a la cabeza', esperadme: '⏸ Esperadme: todo tu equipo te espera', tren: '🚂 Tren: os ponéis en fila para tu final', libres: '🕊 Libres: cada uno su carrera', comed: '🍌 Comed: los tuyos comen en el próximo rato tranquilo' };
const hayEquipo = () => rivales.lista.some(r => r.tipo === 'bot' && r.equipo === 2 && !r.llego);   /* 10-dic: también viendo la carrera: mandas tú a tu equipo */
const ESP = { sigue: 'carlos' };
function espSeguido(){ const B = rivales.lista.filter(r => r.tipo === 'bot' && !r.llego), L = B.length ? B : rivales.lista.filter(r => r.tipo === 'bot'); if (!L.length) return null;
  if (ESP.sigue === 'cabeza') return L.reduce((a, b) => b.d > a.d ? b : a);
  if (ESP.sigue === 'peloton') { const o = L.slice().sort((a, b) => b.d - a.d), G = []; for (const x of o) { const g = G[G.length - 1]; if (g && g[g.length - 1].d - x.d < 25) g.push(x); else G.push([x]); } const m = G.reduce((a, b) => b.length > a.length ? b : a); return m[m.length >> 1]; }
  return L.find(b => b.avatar === ESP.sigue) || L.find(b => b.avatar === 'carlos') || L[0]; }
function darOrden(o){ if (!hayEquipo()) return;
  // v216 (Carlos: «los outsider y otros comen? hay que mandarles... Susana se ha quedado sin gasolina»): «Comed» no quita las otras órdenes
  if (o === 'comed') { if (!comidaActiva()) { aviso3d('🍌 Esta carrera es sin comer ni beber (ajustes de la carrera)'); return; } const mios = rivales.lista.filter(r => r.tipo === 'bot' && r.equipo === 2 && !r.llego);
    mios.forEach(b => { if (!b.gl) return; b.gl.olvido = 0; b.gl.mandado = 600; }); narrar('alta', '🍌 Orden al equipo: comed. Los tuyos comerán en cuanto la carrera se calme', 'ordComed'); return; }
  carrera.orden = o; const mios = rivales.lista.filter(r => r.tipo === 'bot' && r.equipo === 2);
  for (const b of mios) { b.conmigo = false; b.tirad = false; b.espera = false; if (b.trenMio) { b.tren = false; b.trenMio = false; } }
  const ref = sesion.espect ? ((rivales.lista.find(r => r.avatar === USUARIO) || {}).d ?? ruta.dist) : ruta.dist, cerca = b => Math.abs(b.d - ref) < 150;   /* viendo la carrera, cerca de tu muñeco */
  if (o === 'venid') mios.filter(b => b.rol === 'outsider' && cerca(b)).forEach(b => b.conmigo = true);
  if (o === 'tirad') mios.filter(b => b.rol === 'gregario' && cerca(b) && (b.fStam || 1) > 0.35).forEach(b => b.tirad = true);
  if (o === 'esperadme') { mios.filter(b => !b.llego).forEach(b => b.espera = true); carrera.tEspera = 0; }   // v217 (Carlos): espera todo tu equipo, no solo los gregarios
  if (o === 'tren') mios.filter(b => cerca(b) && (b.fStam || 1) > 0.35).forEach(b => { b.tren = true; b.trenMio = true; });
  const n = mios.filter(b => b.conmigo || b.tirad || b.espera || b.trenMio).length;
  aviso3d(ORDEN_TXT[o] + (o !== 'libres' ? ' (' + n + ')' : ''), 3500); narrar('alta', ORDEN_TXT[o].replace(/^\S+\s/, '') + (o !== 'libres' && !n ? '… pero no tienes a nadie cerca' : ''), 'orden');
  pintarOrdenes(); }
function pintarOrdenes(){ let P = document.getElementById('ordenes3d');
  if (!P && sesion.corriendo && hayEquipo()) {   /* 10-dic (Carlos: «¿las instrucciones de equipo ya están pasadas?»): el panel «Tu equipo» del viejo, tal cual */
    if (!document.getElementById('ordenesCss')) { const st = document.createElement('style'); st.id = 'ordenesCss'; st.textContent = '#ordenes3d{position:fixed;left:368px;bottom:60px;z-index:1600;display:flex;flex-direction:column;gap:4px;background:rgba(13,17,23,.72);border:1px solid #30363d;border-radius:10px;padding:6px}#ordenes3d[hidden]{display:none}#ordenes3d .tt{font:700 11px system-ui;color:#9aa4ad;text-align:center}#ordenes3d button{font:600 12px system-ui;color:#e8eaed;background:#161b22;border:1px solid #30363d;border-radius:7px;padding:4px 8px;text-align:left;cursor:pointer}#ordenes3d button.on{background:#c60b1e;border-color:#c60b1e}'; document.head.appendChild(st); }   /* 12-dic (Carlos: «¿cómo sale el cuadro de instrucciones para los gregarios? no lo he visto»): aquí $() nunca da «no existe» (devuelve un hueco), así que el estilo no se ponía y el cuadro quedaba arriba, tapado; ahora se mira de verdad, y va por encima del bloque de carrera */
    P = document.createElement('div'); P.id = 'ordenes3d'; P.hidden = true; P.innerHTML = '<span class="tt">Tu equipo 🇪🇸</span><button data-o="venid" title="7">7 · Venid conmigo</button><button data-o="tirad" title="8">8 · Tirad</button><button data-o="esperadme" title="9">9 · Esperadme</button><button data-o="tren" title="0">0 · Tren</button><button data-o="libres" title="X">X · Libres</button>' + (comidaActiva() ? '<button data-o="comed">🍌 Comed</button>' : ''); document.body.appendChild(P); }
  if (!P) return; const ver = sesion.corriendo && hayEquipo() && !!(window.ORD_SIM && ORD_SIM.abierta); P.hidden = !ver; if (!ver) return;   /* 12-dic (Carlos: «poder abrir y cerrar la pantalla de órdenes… con la A, cerrarla con la Z o con la A otra vez»): solo se ve abierto */
  P.querySelectorAll('button').forEach(b => { b.classList.toggle('on', carrera.orden === b.dataset.o); b.onclick = () => darOrden(b.dataset.o); }); }
// v217 (Carlos: «he roto la cadena y los gregarios no me han esperado tras dar la orden»): con una orden tuya, mandan sobre el latigazo, colocarse, abanico, rueda y ataques en bajada
const conOrden = b => b.equipo === 2 && !!(b.espera || b.conmigo || b.tirad || b.trenMio);
// v217 (Carlos: «habla de ventaja 0:49 como las doce y 49, no como 49 segundos»): los tiempos se dicen en palabras
function tiemposHablados(s){ const u = (n, uno, var_) => n === 1 ? (uno === 'hora' ? 'una ' : 'un ') + uno : n + ' ' + var_;
  return s.replace(/([+−-]?)\b(\d{1,2}):(\d{2}):(\d{2})\b/g, (_, sg, h, m, x) => (sg ? (sg === '+' ? 'más ' : 'menos ') : '') + [+h ? u(+h, 'hora', 'horas') : '', +m ? u(+m, 'minuto', 'minutos') : '', +x ? u(+x, 'segundo', 'segundos') : ''].filter(Boolean).join(' y '))
          .replace(/([+−-]?)\b(\d{1,2}):(\d{2})\b(?!\s*h\b)/g, (_, sg, m, x) => (sg ? (sg === '+' ? 'más ' : 'menos ') : '') + ([+m ? u(+m, 'minuto', 'minutos') : '', +x ? u(+x, 'segundo', 'segundos') : ''].filter(Boolean).join(' y ') || 'cero segundos')); }
/* v285 (Carlos: «los narradores pueden ir narrando por dónde pasa la carrera… "El pelotón pasa por la Estación de Príncipe Pío, y afrontan las rampas de la Cuesta de San Vicente"»):
   guía de sitios del critérium de Madrid. Andrés dice por dónde pasáis; Marga añade un dato (fecha, o la pendiente medida en la propia ruta); en meta, la vuelta. */
const GUIA_MADRID = [
  [40.42007, -3.72011, '{S} pasa junto a la Estación de Príncipe Pío y afronta las rampas de la Cuesta de San Vicente', null, 669],
  [40.42210, -3.71291, '{S} corona en la Plaza de España y enfila la Gran Vía', null],
  [40.42023, -3.70471, '{S} baja por la Gran Vía, por Callao, camino del Edificio Metrópolis', 'La Gran Vía se fue abriendo por tramos entre 1910 y 1929'],
  [40.41894, -3.69595, '{S} pasa bajo la cúpula del Edificio Metrópolis y baja hacia Cibeles', null],
  [40.41939, -3.69369, '{S} rodea la Cibeles y sube por el Paseo de Recoletos hacia Colón', 'El Palacio de Cibeles, el de las torres blancas, es hoy el Ayuntamiento de Madrid'],
  [40.42398, -3.68812, '{S} deja atrás Colón y gira por la calle de Serrano', null],
  [40.41966, -3.68793, '{S} pasa junto a la Puerta de Alcalá y entra en el Retiro', 'La Puerta de Alcalá la mandó levantar Carlos III; se terminó en 1778'],
  [40.41872, -3.68441, '{S} bordea el Estanque del Retiro, con el monumento a Alfonso XII al fondo', null],
  [40.41420, -3.68114, '{S} pasa junto al Palacio de Cristal', 'El Palacio de Cristal se construyó en 1887 para la Exposición de Filipinas'],
  [40.41110, -3.68233, '{S} llega a la Glorieta del Ángel Caído', 'Dicen que es de las pocas estatuas del mundo dedicadas al diablo'],
  [40.40964, -3.68908, '{S} sale del Retiro y se lanza por la Cuesta de Moyano, entre las casetas de libros', null, 279],
  [40.40947, -3.69209, '{S} gira en Atocha y sube por el Paseo del Prado, delante del Museo del Prado', null],
  [40.41469, -3.69338, '{S} pasa por la Fuente de Neptuno', 'Neptuno es la fuente donde celebra sus títulos el Atlético de Madrid'],
  [40.41917, -3.69283, '{S} vuelve a la Cibeles', 'Y aquí, en la Cibeles, los celebra el Real Madrid'],
  [40.41951, -3.69328, '{S} sube por la calle de Alcalá, junto al Banco de España, camino de Sol', null, 565],
  [40.41686, -3.70352, '{S} entra en la Puerta del Sol, delante de la Real Casa de Correos', 'Bajo ese reloj se toman las uvas en Nochevieja, y en la acera de enfrente está el kilómetro cero'],
  [40.41642, -3.70577, '{S} enfila la Calle Mayor', null],
  [40.41510, -3.71502, '{S} pasa entre la Catedral de la Almudena y el Palacio Real y se lanza por la Cuesta de la Vega', 'La Almudena tardó más de un siglo: se empezó en 1883 y se consagró en 1993', 330],
  [40.41399, -3.72161, '{S} baja a Madrid Río, junto al Manzanares', null]];
const GUIA_META = [40.41717, -3.72150], GUIA_POS = [465, 1176, 2069, 2832, 3031, 4010, 4535, 4960, 5962, 6461, 7343, 7621, 8238, 8748, 8842, 9789, 10023, 10840, 11678];
const guiaV = { clave: null, P: [], vueltas: [], hecho: new Set(), dAnt: null };
function guiaPasos(la, lo){ const P = ruta.pts, out = []; if (!P || !P.length) return out; const kx = 111320 * Math.cos(la * Math.PI / 180); let mejor = null;
  for (let i = 0; i < P.length; i++) { const d = Math.hypot((P[i].lat - la) * 111320, (P[i].lon - lo) * kx);
    if (d < 40) { if (!mejor || d < mejor.e) mejor = { e: d, d: P[i].d != null ? P[i].d : i * 10 }; } else if (mejor && d > 120) { out.push(mejor.d); mejor = null; } }
  if (mejor) out.push(mejor.d); return out; }
function guiaSujeto(){ const yo = (U && U.nombre) || ''; if (typeof rivales === 'undefined') return yo || 'La carrera';
  const B = rivales.lista.filter(r => r.tipo === 'bot' && !r.llego), cerca = B.filter(r => Math.abs((r.d || 0) - ruta.dist) < 25).length + (sesion.espect ? 0 : 1);
  if (cerca >= 10) return 'El pelotón'; if (cerca >= 3) return 'El grupo';
  if (sesion.espect) { const S = espSeguido(); return (S && (S.nombre || S.nom)) || 'La carrera'; } return yo || 'La carrera'; }
function guiaMadrid(){ if (!sesion.corriendo || sesion.zwoRuta || !ruta.pts || !ruta.total) return; if (sesion.demo && (demo.x || 1) > 1) return;
  const clave = ruta.total + ':' + ruta.pts.length; if (guiaV.clave !== clave) { guiaV.clave = clave; guiaV.hecho = new Set(); guiaV.dAnt = null;
    guiaV.vueltas = guiaPasos(GUIA_META[0], GUIA_META[1]); guiaV.P = []; if (guiaV.vueltas.length < 2) return;
    const L0 = guiaV.vueltas[1] - guiaV.vueltas[0], esc = L0 / 11988;   /* metros de cada sitio dentro de la vuelta, medidos en el trazado de Madrid: sirve para no confundir las dos pasadas por Cibeles y Alcalá */
    GUIA_MADRID.forEach((g, j) => { for (const d of guiaPasos(g[0], g[1])) { const r = ((d - guiaV.vueltas[0]) % L0 + L0) % L0; if (Math.abs(r - GUIA_POS[j] * esc) < 350) guiaV.P.push({ d, j }); } }); guiaV.P.sort((a, b) => a.d - b.d); }
  if (guiaV.vueltas.length < 2) return; const d = ruta.dist, d0 = guiaV.dAnt; guiaV.dAnt = d; if (d0 == null || d < d0 || d - d0 > 200) return;
  const L = guiaV.vueltas[1] - guiaV.vueltas[0], N = Math.max(1, Math.round((ruta.total - guiaV.vueltas[0]) / L));
  for (const v of guiaV.vueltas) { if (v <= d0 || v > d) continue; const k = Math.round((v - guiaV.vueltas[0]) / L) + 1; if (k < 2 || k > N || guiaV.hecho.has('v' + k)) continue; guiaV.hecho.add('v' + k);
    narrar('alta', k === N ? '🔔 ¡Campana! Última vuelta al circuito de Madrid' : 'Empieza la vuelta ' + k + ' de ' + N + ' al circuito de Madrid', 'guiaV' + k);
    comentar('alta', 'Cada vuelta son ' + (L / 1000).toFixed(1).replace('.', ',') + ' km: quedan ' + ((ruta.total - d) / 1000).toFixed(1).replace('.', ',') + ' km hasta la meta', 'guiaVc' + k, 1000); }
  for (const p of guiaV.P) { if (p.d <= d0 || p.d > d || guiaV.hecho.has(p.d)) continue; guiaV.hecho.add(p.d); const g = GUIA_MADRID[p.j];
    narrar('media', '📍 ' + g[2].replace('{S}', guiaSujeto()), 'guia' + p.d);
    let extra = g[3]; if (g[4]) { const a = puntoEn(p.d), b = puntoEn(p.d + g[4]), ea = a.ele != null ? a.ele : a.eleBruta, eb = b.ele != null ? b.ele : b.eleBruta;
      if (ea != null && eb != null) { const pc = (eb - ea) / g[4] * 100; if (Math.abs(pc) >= 1) extra = (pc > 0 ? 'Son ' : 'Bajada de ') + g[4] + ' metros al ' + (pc > 0 ? '' : '−') + Math.abs(pc).toFixed(1).replace('.', ',') + ' % de media' + (extra ? '. ' + extra : ''); } }
    if (extra && p.d < guiaV.vueltas[1]) comentar('alta', extra, 'guiaC' + p.d, 1000); } }   /* los datos de Marga, solo en la primera vuelta: después cansan */
setInterval(() => { try { guiaMadrid(); } catch(e) {} }, 1000);
/* 24-dic (Carlos: «monta la carrera» de Segovia): lo mismo para el Critérium de Segovia. Cada sitio va por sus coordenadas del mundo (X, Y): se busca su metro en la vuelta que se está rodando, así vale en los dos sentidos */
const GUIA_SEGOVIA = [
  [9940, 103037, '{S} rueda sobre los adoquines de la Calle Real, con el Acueducto a un paso', 'El Acueducto es romano, y sus sillares de granito se sostienen sin argamasa', 'acueducto'],
  [9797, 103036, '{S} deja a un lado la Casa de los Picos', 'La fachada tiene más de seiscientas puntas de granito', 'picos'],
  [9685, 103125, '{S} pasa junto a la iglesia de San Martín, en plena Calle Real', null, 'sanmartin'],
  [9452, 103273, '{S} cruza la Plaza Mayor de Segovia', 'Aquí proclamaron reina de Castilla a Isabel la Católica, en 1474', 'plazamayor'],
  [9385, 103325, '{S} pasa al pie de la Catedral', 'La llaman la Dama de las Catedrales, y se empezó en 1525', 'catedral'],
  [9135, 103260, '{S} pasa junto a la Puerta de San Andrés, en la muralla', null, 'sanandres'],
  [8690, 103310, '{S} rodea el Alcázar por debajo, por el valle del Clamores', 'El Alcázar ardió en 1862 y hubo que restaurarlo', 'alcazar'],
  [8560, 103900, '{S} llega al santuario de la Fuencisla, el punto más bajo de la vuelta', 'La Virgen de la Fuencisla es la patrona de Segovia', 'fuencisla'],
  [8760, 103800, '{S} tiene a la vista la iglesia de la Vera Cruz', 'La Vera Cruz es de planta casi redonda, y se consagró en 1208', 'veracruz'],
  [9300, 103690, '{S} rueda bajo la muralla norte', null, 'muralla'],
  [10080, 103420, '{S} pasa por debajo de San Juan de los Caballeros', null, 'sanjuan']];
const guiaSg = { clave: null, L: 0, N: 0, P: [], hecho: new Set(), dAnt: null };
function guiaSegovia(){ const C = window.CIRC; if (!sesion.corriendo || sesion.zwoRuta || !ruta.pts || !ruta.total || !C || !C.activo || !C.c || !/^crit-segovia/.test(C.c.id || '') || !C.P) return; if (sesion.demo && (demo.x || 1) > 1) return;
  const clave = C.L + ':' + ruta.total + ':' + C.P[5].slice(0, 2).join(); if (guiaSg.clave !== clave) { Object.assign(guiaSg, { clave, L: C.L, N: Math.max(1, Math.round(ruta.total / C.L)), hecho: new Set(), dAnt: null });
    guiaSg.P = GUIA_SEGOVIA.map(([x, y], j) => { let k0 = 0, bd = 1e9; C.P.forEach((q, k) => { const e = Math.hypot(q[0] - x, q[1] - y); if (e < bd) { bd = e; k0 = k; } }); return { s: C.S[k0], j, e: bd }; }).filter(p => p.e < 160); }
  const d = ruta.dist, d0 = guiaSg.dAnt, L = guiaSg.L, N = guiaSg.N; guiaSg.dAnt = d; if (d0 == null || d < d0 || d - d0 > 200) return;
  for (let k = 2; k <= N; k++) { const v = (k - 1) * L; if (v <= d0 || v > d || guiaSg.hecho.has('v' + k)) continue; guiaSg.hecho.add('v' + k);
    narrar('alta', k === N ? '🔔 ¡Campana! Última vuelta al circuito de Segovia' : 'Empieza la vuelta ' + k + ' de ' + N + ' al circuito de Segovia', 'guiaSg' + k); comentar('alta', 'Quedan ' + ((ruta.total - d) / 1000).toFixed(1).replace('.', ',') + ' km hasta la meta, junto al Acueducto', 'guiaSgc' + k, 1000); }
  for (let k = 0; k < N; k++) for (const p of guiaSg.P) { const s = k * L + p.s; if (s <= d0 || s > d || guiaSg.hecho.has(s)) continue; guiaSg.hecho.add(s); const g = GUIA_SEGOVIA[p.j]; narrar('media', '📍 ' + g[2].replace('{S}', guiaSujeto()), 'guiaSg' + s); const dSg = (g[4] && window.guiaPozo && guiaPozo(g[4], true)) || (k === 0 ? g[3] : null); if (dSg) comentar('alta', dSg, 'guiaSgd' + s, 1000);   /* P116: cada vuelta, el dato siguiente */ } }
window.guiaSegoviaPuntos = () => guiaSg; setInterval(() => { try { guiaSegovia(); } catch (e) { window.errorGuiaSegovia = String(e).slice(0, 200); } }, 1000);
/* v291 (Carlos: «hay una cueva grande entre Alboreca y Olmedillas donde se guardaban las ovejas y se puede visitar»; posición leída de su captura del mapa del IGN, «Cuevas de Olmedilla»):
   sitios sueltos que se dibujan en cualquier ruta que pase cerca (boca en la roca y letrero mirando a la carretera) y que los locutores nombran al pasar */
/* v292 (Carlos: «algo que quede junto a la carretera y para decorar, tampoco hay que llenar el simulador»): los sitios salen de recursos/sitios.js (Nomenclátor del IGN, a menos de 150 m de alguna ruta, uno cada 3 km como mucho) */
const SITIO_DATO = { 'Cuevas de Olmedilla': 'Ahí se guardaban las ovejas, y hoy se pueden visitar' };
const SITIOS_EXTRA = (() => { const L = []; for (const x of ((window.RECURSOS_SIM && RECURSOS_SIM.sitios) || [])) { const art = /^(Castillo|Mirador)\b/.test(x.n) ? 'el ' : 'la ';
    L.push({ nombre: x.n, lat: x.lat, lon: x.lon, tipo: x.t, dice: '{S} pasa junto a ' + art + x.n, dato: SITIO_DATO[x.n] || null }); } return L; })();
function ponerSitiosExtra(){ if (typeof v3 === 'undefined' || !v3 || !v3.construido || !v3.escena || !v3.via || !v3.cercana || !v3.aXZ || !v3.suelo) return; if (v3._sitiosEsc === v3.escena) return; v3._sitiosEsc = v3.escena;
  for (const S of SITIOS_EXTRA) { const q = v3.aXZ(S.lat, S.lon); if (!isFinite(q.x)) continue; const c = v3.cercana(q.x, q.z); if (!c || c.d > 200) continue; const v = v3.via[c.i];
    let dx = q.x - v.x, dz = q.z - v.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const lejos = Math.max(16, Math.min(S.tipo === 'cueva' ? 45 : 150, L)), x = v.x + dx * lejos, z = v.z + dz * lejos, y = v3.suelo(x, z);   /* en su sitio real, pero nunca a menos de 16 m de la carretera (la cueva, a 45 m como mucho para que se vea) */
    const G = new THREE.Group(), roca = new THREE.MeshLambertMaterial({ color: 0x9a8b74, flatShading: true }), roca2 = new THREE.MeshLambertMaterial({ color: 0x857862, flatShading: true }), negro = new THREE.MeshBasicMaterial({ color: 0x0b0907, side: THREE.DoubleSide });
    const caja = (w, h, d, m, px, py, pz) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(px, py, pz); G.add(g); return g; }, piedra = new THREE.MeshLambertMaterial({ color: 0xb8ab94 }), cal = new THREE.MeshLambertMaterial({ color: 0xf1ece2 }), teja = new THREE.MeshLambertMaterial({ color: 0xa4502f }), madera = new THREE.MeshLambertMaterial({ color: 0x6b4a2f });
    const iglesiaCerca = S.tipo === 'ermita' && window.RECURSOS_SIM && RECURSOS_SIM.iglesias && RECURSOS_SIM.iglesias.l.some(([la, lo]) => Math.hypot((la - S.lat) * 110574, (lo - S.lon) * 84000) < 80);   /* v336 (Carlos: «en la ermita sale un reflejo»): había dos ermitas una encima de otra; si ya está la de la lista de iglesias, esta no se dibuja */
    const tapada = iglesiaCerca || (v3.edifTapado && v3.edifTapado(x, z));   /* si ya hay un edificio de OSM en ese punto (ermita dentro del pueblo), no se dibuja otro: solo el letrero y la narración */
    if (S.tipo === 'cueva') {
    const piedras = [[0, 3.5, -3, 7, 1.3, 0.8, roca], [-6, 2.5, -2, 4.5, 1.1, 0.9, roca2], [6, 2.8, -2.5, 5, 1.2, 0.8, roca2], [0, 8.5, -5, 7.5, 0.8, 0.9, roca2], [-9, 1.5, 0, 3, 0.9, 1, roca], [9, 1.6, 0.5, 3.2, 0.9, 1, roca]];
    for (const [px, py, pz, r, sy, sz, m] of piedras) { const g = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m); g.position.set(px, py, pz); g.scale.set(1, sy, sz); g.rotation.y = px * 0.3; G.add(g); }
    const boca = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24, 0, Math.PI), negro); boca.scale.set(1.3, 1.25, 1); boca.position.set(0, 0.05, 2.2); G.add(boca);   /* la boca: medio arco oscuro */
    const suelo = new THREE.Mesh(new THREE.CircleGeometry(3.4, 18, 0, Math.PI), negro); suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, 0.04, 2.2); suelo.scale.set(1, 0.6, 1); G.add(suelo);
    } else if (tapada) {
    } else if (S.tipo === 'fuente') {   /* fuente de campo: muro de piedra con caño y pilón */
      caja(2.4, 1.5, 0.5, piedra, 0, 0.75, -0.6); caja(2.6, 0.12, 0.6, piedra, 0, 1.56, -0.6); caja(2.6, 0.5, 1.2, piedra, 0, 0.25, 0.3); const ag = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.95), MAD.aguaClara()); ag.position.set(0, 0.46, 0.3); G.add(ag);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), MAD.bronce()); c.rotation.x = Math.PI / 2; c.position.set(0, 1.0, -0.2); G.add(c);
    } else if (S.tipo === 'ermita') {   /* ermita: nave encalada, tejado a dos aguas, espadaña con campana y puerta */
      { const me = mallaIglesia({ L: 13, W: 7, tipo: 1, seed: Math.round(Math.abs(S.lat * 1e5 + S.lon * 7e4)), drop: 1.2, lat: S.lat }); me.rotation.y = -Math.PI / 2; me.position.z = -2; G.add(me); }   /* v336: la misma ermita que las de la lista de iglesias (la de antes era una caja blanca con un tejado que brillaba) */
    } else if (S.tipo === 'castillo') {   /* torre de piedra con almenas */
      caja(6, 11, 6, piedra, 0, 5.5, -2); for (let k = 0; k < 4; k++) for (const sg of [-1, 1]) { caja(1, 1, 0.6, piedra, -2.5 + k * 1.66, 11.5, -2 + sg * 2.7); caja(0.6, 1, 1, piedra, sg * 2.7, 11.5, -4.5 + k * 1.66); }
      caja(1.2, 2.2, 0.1, negro, 0, 1.1, 1.02);
    } else if (S.tipo === 'mirador') {   /* mirador: tarima de madera con barandilla */
      caja(4, 0.2, 3, madera, 0, 0.5, 0); for (const sx of [-1.9, 1.9]) caja(0.12, 1.1, 0.12, madera, sx, 1.1, 1.4); caja(4, 0.1, 0.1, madera, 0, 1.6, 1.4);
    }
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const t = cv.getContext('2d'); t.fillStyle = '#6b3f1f'; t.fillRect(0, 0, 512, 128); t.strokeStyle = '#f3e6c8'; t.lineWidth = 8; t.strokeRect(8, 8, 496, 112);
    t.fillStyle = '#f3e6c8'; let fs = 50; t.font = 'bold 50px sans-serif'; while (fs > 22 && t.measureText(S.nombre).width > 430) { fs -= 2; t.font = 'bold ' + fs + 'px sans-serif'; } t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText(S.nombre, 256, 66);
    const tx = new THREE.CanvasTexture(cv); if ('colorSpace' in tx) tx.colorSpace = THREE.SRGBColorSpace; const mad = new THREE.MeshLambertMaterial({ color: 0x5a3a20 });
    const cartel = new THREE.Group(), tabla = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); tabla.position.y = 2.0; cartel.add(tabla);
    for (const sx of [-1.4, 1.4]) { const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), mad); poste.position.set(sx, 1.2, -0.12); cartel.add(poste); }   /* v296: postes detrás del letrero, sin atravesarlo */
    const cdx = v.x + dx * 9, cdz = v.z + dz * 9; cartel.position.set(cdx, v3.suelo(cdx, cdz), cdz); cartel.rotation.y = Math.atan2(-dx, -dz); v3.escena.add(cartel);   /* letrero en la cuneta, mirando a quien pasa */
    G.position.set(x, y, z); G.rotation.y = Math.atan2(-dx, -dz); v3.escena.add(G); log('3D: ' + S.nombre + ' a ' + Math.round(lejos) + ' m de la carretera (en el mapa, a ' + Math.round(L) + ' m).'); } }
/* v299 (Carlos: «en Olmedillas hay molinos de viento que son característicos, blancos y fáciles de modelar»; posiciones leídas de su captura del mapa del IGN, Alto del Chozo – El Páramo, ±50 m):
   aerogeneradores blancos de 80 m con las palas girando despacio; se ven desde lejos (hasta 4 km de la ruta) */
const MOLINOS = [[41.18594, -2.59190], [41.18522, -2.58902], [41.18385, -2.58572], [41.18171, -2.58141], [41.17994, -2.57869]];
function ponerMolinos(){ if (typeof v3 === 'undefined' || !v3 || !v3.construido || !v3.escena || !v3.cercana || !v3.aXZ || !v3.suelo) return; if (v3._molEsc === v3.escena) return; v3._molEsc = v3.escena;
  const blanco = new THREE.MeshLambertMaterial({ color: 0xf2f3f4 }); let n = 0;
  for (const [la, lo] of MOLINOS) { const q = v3.aXZ(la, lo); if (!isFinite(q.x)) continue; const c = v3.cercana(q.x, q.z); if (!c || c.d > 4000) continue;
    const G = new THREE.Group(), y = v3.suelo(q.x, q.z), torre = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.2, 80, 12), blanco); torre.position.y = 40; G.add(torre);
    const gond = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 10), blanco); gond.position.set(0, 81.5, -1.5); G.add(gond);
    const rotor = new THREE.Group(); rotor.position.set(0, 81.5, 3.8); const buje = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), blanco); buje.scale.z = 1.4; rotor.add(buje);
    for (let b = 0; b < 3; b++) { const pala = new THREE.Mesh(new THREE.BoxGeometry(2.2, 40, 0.45), blanco); pala.geometry.translate(0, 21, 0); const s = pala.geometry.getAttribute('position'); for (let i = 0; i < s.count; i++) { const yy = s.getY(i); s.setX(i, s.getX(i) * (1 - yy / 48)); } s.needsUpdate = true; pala.geometry.computeVertexNormals(); pala.rotation.z = b * 2 * Math.PI / 3; rotor.add(pala); }
    G.add(rotor); const t0 = (la * 1000) % 7; torre.onBeforeRender = () => { rotor.rotation.z = -(performance.now() / 1000 * 1.1 + t0); };   /* unas 10 vueltas por minuto */
    G.position.set(q.x, y - 0.5, q.z); G.rotation.y = 0.8; v3.escena.add(G); n++; }
  if (n) log('3D: ' + n + ' molinos de viento.'); }
setInterval(() => { try { ponerMolinos(); } catch(e) {} }, 1500);
const guiaS = { clave: null, P: [], hecho: new Set(), dAnt: null };
function guiaSitios(){ if (!sesion.corriendo || !ruta.pts || !ruta.total) return; if (sesion.demo && (demo.x || 1) > 1) return; const clave = ruta.total + ':' + ruta.pts.length;
  if (guiaS.clave !== clave) { guiaS.clave = clave; guiaS.hecho = new Set(); guiaS.dAnt = null; guiaS.P = []; const P = ruta.pts;
    SITIOS_EXTRA.forEach((S, j) => { const kx = 111320 * Math.cos(S.lat * Math.PI / 180); let mejor = null; for (let i = 0; i < P.length; i++) { const e = Math.hypot((P[i].lat - S.lat) * 111320, (P[i].lon - S.lon) * kx);
        if (e < 200) { if (!mejor || e < mejor.e) mejor = { e, d: P[i].d }; } else if (mejor && e > 400) { guiaS.P.push({ d: Math.max(0, mejor.d - 60), j }); mejor = null; } } if (mejor) guiaS.P.push({ d: Math.max(0, mejor.d - 60), j }); }); }
  const d = ruta.dist, d0 = guiaS.dAnt; guiaS.dAnt = d; if (d0 == null || d < d0 || d - d0 > 200) return;
  for (const p of guiaS.P) { if (p.d <= d0 || p.d > d || guiaS.hecho.has(p.d)) continue; guiaS.hecho.add(p.d); const S = SITIOS_EXTRA[p.j];
    narrar('media', '📍 ' + S.dice.replace('{S}', guiaSujeto()), 'sitio' + p.d); if (S.dato) comentar('alta', S.dato, 'sitioC' + p.d, 1000); } }
setInterval(() => { try { ponerSitiosExtra(); guiaSitios(); } catch(e) {} }, 1000);
// v229 (Carlos: «¿hay narrador en las grupetas? con consejos de comer, beber, resúmenes de dónde voy y cómo voy de datos»): comentarista de entrenamiento en grupeta y en ruta libre (no en carrera ni en .zwo)
const ENTRENO = { t: -1 };
function minutosHablados(s){ const m = Math.round(s / 60), h = Math.floor(m / 60), r = m % 60; return (h ? (h === 1 ? 'una hora' : h + ' horas') + (r ? ' y ' : '') : '') + (r || !h ? (r === 1 ? 'un minuto' : r + ' minutos') : ''); }
function comentaristaEntreno(){
  if (!sesion.corriendo || sesion.pausa || sesion.espect || sesion.demo || sesion.zwoRuta || !ruta.activa) return;
  const bots = rivales.lista.filter(r => r.tipo === 'bot'); if (bots.length && !bots.some(r => r.grupeta)) return;   // en carrera ya hablan los de siempre
  const t = sesion.tTotal || 0; if (t < 60) { ENTRENO.t = -1; return; }
  if (ENTRENO.t < 0) ENTRENO.t = 0; const ya = k => ENTRENO[k] === true, hecho = k => ENTRENO[k] = true, cada = (seg, k) => { const n = Math.floor(t / seg); if (n >= 1 && ENTRENO[k] !== n) { ENTRENO[k] = n; return n; } return 0; };
  const M = sesion.mediasVivo || {}, wMed = M.w ? Math.round(M.w) : null, pMed = M.p ? Math.round(M.p) : null, km = (kmHechos() / 1000).toFixed(1).replace('.', ',');
  const grupeta = bots.some(r => r.grupeta), cc = carreraConf(), obj = grupeta ? (cc.objW || wGrupeta()) : null;   /* v231: la media objetivo que elijas */
  // beber cada 15 min; comer cada 40 (a partir de los 40)
  let n;
  if ((n = cada(15 * 60, 'beber'))) { narrar('media', '💧 Llevas ' + minutosHablados(t) + ': bebe un buen trago', 'beber' + n); return; }
  if (t >= 40 * 60 && (n = cada(40 * 60, 'comer'))) { narrar('media', '🍌 Toca comer algo: una barrita o un gel, unos 30 o 40 gramos de hidratos', 'comer' + n); return; }
  // resumen cada 10 min
  if ((n = cada(10 * 60, 'resumen'))) {
    let s = '📊 ' + minutosHablados(t) + ' y ' + km + ' kilómetros.' + (wMed ? ' Media de ' + wMed + ' vatios' : '') + (pMed ? ' y ' + pMed + ' pulsaciones' : '') + '.';
    if (obj && wMed) { const d = wMed - obj; s += Math.abs(d) <= 2 ? ' Justo en tu objetivo de ' + obj + '.' : d > 0 ? ' Vas ' + d + ' por encima del objetivo de ' + obj + '.' : ' Te faltan ' + (-d) + ' para el objetivo de ' + obj + ': sube un poco.'; }
    const falta = (ruta.total - ruta.dist) / 1000; if (falta > 0.5) s += ' Quedan ' + falta.toFixed(1).replace('.', ',') + ' kilómetros.';
    narrar('media', s, 'resumen' + n); return; }
  // dónde vas y lo que viene, a mitad de cada tramo de 10 min
  if (t >= 300 && ENTRENO.donde !== Math.floor((t - 300) / 600)) {
    ENTRENO.donde = Math.floor((t - 300) / 600); let s = '';
    try { const p = puntoEn(ruta.dist), L = (window.RECURSOS_SIM && RECURSOS_SIM.lugares && RECURSOS_SIM.lugares.pueblos) || []; let best = null;
      for (const q of L) { const d = haversine({ lat: p.lat, lon: p.lon }, { lat: q[1], lon: q[2] }); if (d < 3000 && (!best || d < best.d)) best = { n: q[0], d }; }
      if (best) s += '📍 Vas ' + (best.d < 700 ? 'por ' : 'cerca de ') + best.n + '. '; } catch(e) {}
    // la próxima subida de verdad (más de 800 m al 4 % o más) en los próximos 15 km
    try { const P = ruta.pts, i0 = Math.max(0, Math.floor(ruta.dist / 10)); let sub = null;
      for (let i = i0; i < Math.min(P.length - 80, i0 + 1500) && !sub; i += 5) { let j = i; while (j + 10 < P.length && (P[j + 10].ele - P[j].ele) / ((P[j + 10].d - P[j].d) || 1) > 0.025) j += 10;
        const L = P[j].d - P[i].d; if (L >= 800 && (P[j].ele - P[i].ele) / L >= 0.04) sub = { a: P[i].d - ruta.dist, L, g: (P[j].ele - P[i].ele) / L * 100 }; }
      if (sub) s += sub.a < 300 ? '⛰️ Estás en una subida: quedan ' + (sub.L / 1000).toFixed(1).replace('.', ',') + ' kilómetros al ' + Math.round(sub.g) + ' por ciento.' : '⛰️ En ' + (sub.a / 1000).toFixed(1).replace('.', ',') + ' kilómetros empieza una subida de ' + (sub.L / 1000).toFixed(1).replace('.', ',') + ' kilómetros al ' + Math.round(sub.g) + ' por ciento.';
      else s += 'Sin subidas fuertes en los próximos 15 kilómetros.'; } catch(e) {}
    if (s) narrar('media', s, 'donde' + ENTRENO.donde); return; }
  // deriva: vatios por pulsación de los minutos 10–30 frente a los últimos 10, a los 40, 70 y 100 min
  for (const m of [40, 70, 100]) if (t >= m * 60 && !ya('deriva' + m)) { hecho('deriva' + m);
    const R = (sesion.registro || []).filter(x => x && x.w > 30 && x.p > 60 && !x.pausa), t0 = R.length ? R[0].ts : 0, ef = (a, b) => { const S = R.filter(x => x.ts - t0 >= a && x.ts - t0 < b); if (S.length < 120) return null; return S.reduce((s2, x) => s2 + x.w, 0) / S.reduce((s2, x) => s2 + x.p, 0); };
    const e1 = ef(600, 1800), e2 = ef(t - 600, t + 60); if (!e1 || !e2) continue; const dv = Math.round((e1 / e2 - 1) * 100);
    narrar('media', dv >= 8 ? '❤ Deriva del ' + dv + ' por ciento: el pulso sube para los mismos vatios. Bebe y afloja un poco' : dv >= 4 ? '❤ Deriva del ' + dv + ' por ciento, todavía normal. Sigue bebiendo' : '❤ Pulso estable para tus vatios: deriva del ' + Math.max(0, dv) + ' por ciento. Muy bien', 'deriva' + m); return; }
}
setInterval(() => { try { comentaristaEntreno(); } catch(e) {} }, 4000);
function ordenEnBot(b, obj, F, g, resta){
  const yoD = ruta.dist, gap = yoD - b.d, vYo = Math.max(1, velocidadRuta() || 1);
  // v218 (Carlos: «hemos ganado los tres españoles… la instrucción seguidme les ha hecho estar delante a pesar de no tener energía»): vacíos, se descuelgan
  if (b.conmigo && (b.vacia || b.wp < 0.08 * b.wpMax || (b.gl && b.gl.paj) || (b.fStam || 1) < 0.35)) { b.conmigo = false; b.noSigue = 90; if (Math.abs(gap) < 400) narrar('media', '😮‍💨 ' + b.nombre + ' no puede seguirte: se ha quedado sin fuerzas', 'noSigue' + b.dorsal); }
  if (b.conmigo) { if (gap > 2) return Math.max(obj, Math.min(F * 1.18, curvaPot(b, Math.max(5, b.esf)))); if (gap > -8) return Math.max(obj, Math.min(F * 1.3, potenciaPara(vYo * 1.0, g, 0.3, b.q))); }   // a tu rueda o dando relevo a tu lado (como mucho el 130 % de su FTP)
  if (b.tirad) { if ((b.fStam || 1) < 0.35 || b.wp < 0.12 * b.wpMax) { b.tirad = false; b.noTira = 60; if (Math.abs(gap) < 300) narrar('media', b.nombre + ' se aparta: ha tirado todo lo que tenía', 'aparta' + b.dorsal); } else return Math.max(obj, F * (g > 2 ? 1.0 : 0.95)); }
  if (b.espera) { if (gap < -20) return Math.min(obj, F * 0.35); if (gap < -2) return potenciaPara(Math.max(2, vYo * 1.03), g, 0, b.q); }   // te esperan y, cuando llegas, te hacen de liebre
  return obj; }
const INC = { pinchazo: ['🔧', 'Pinchazo', 20, 40], cadena: ['⛓', 'Se le sale la cadena', 10, 20], 'avería': ['⚙', 'Avería', 40, 90], caida: ['🤕', 'Caída', 8, 15] };
function cocheEquipo(d, lat, color){ if (!v3.escena || !(window.RECURSOS_SIM && RECURSOS_SIM.coches)) return null; const ks = Object.keys(RECURSOS_SIM.coches); if (!ks.length) return null;
  const c = { d, lat, g: null }; modeloCoche(ks[0]).then(m => { const g = m.clone(); g.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (o.material.color) o.material.color.set(color || 0xc60b1e); } }); c.g = g; v3.escena.add(g); }).catch(() => {}); return c; }
function quitarCoche(c){ if (c && c.g && c.g.parent) c.g.parent.remove(c.g); }
function pasoIncidentes(bots, dt){ dt = dt || 1; if (!carrera.incid) return;
  for (const I of carrera.incid) { if (I.hecho) continue; const yo = I.quien === 'yo', d = yo ? ruta.dist : I.quien.d; if (d < I.d || (!yo && I.quien.llego)) continue; I.hecho = true;
    const [ico, txt, a, b] = INC[I.tipo], dur = a + Math.random() * (b - a), resta = dMeta() - d;
    if (yo) { if (resta >= 3000 && hayEquipo() && carrera.orden !== 'esperadme') { darOrden('esperadme'); carrera.esperaAuto = true; }   // v217 (Carlos: «al romper la cadena no me han esperado»): tu equipo se para solo a esperarte
      sesion.incid = { ini: sesion.tTotal, v0: velYo.v, hasta: sesion.tTotal + dur, tipo: I.tipo, latAnt: carrera.yoLatObj || 0 }; carrera.yoLatObj = Math.min(2.2, Math.max(0.3, anchoEn(ruta.dist) - 0.7)); sesion.incid.coche = cocheEquipo(ruta.dist - 7, 3.4, 0xc60b1e);
      if (resta < 3000) { const ref = bots.filter(x => !x.llego && x.d >= ruta.dist - 5 && x.d - ruta.dist < 30).sort((p, q) => p.d - q.d)[0]; sesion.neutralRef = ref || null; }
      narrar('alta', ico + ' ¡' + txt + '! Te paras ' + Math.round(dur) + ' s' + (resta < 3000 ? ' · últimos 3 km: te dan el tiempo de tu grupo' : (carrera.orden === 'esperadme' ? ' · tu equipo te espera' : ' · da la orden 9 si quieres que te esperen')), 'incYo'); }
    else { const x = I.quien; x.parado = dur; if (I.tipo === 'caida') { x.caido = true; x.parado0 = dur; x.vCae = x.v || 0; } x.coche = cocheEquipo(x.d - 7, 3.4, x.color);
      if (resta < 3000) x.neutralRef = bots.filter(o => o !== x && !o.llego && o.d >= x.d - 5 && o.d - x.d < 30).sort((p, q) => p.d - q.d)[0] || (ruta.dist >= x.d - 5 && ruta.dist - x.d < 30 ? 'yo' : null);
      if (x.rol === 'lider' && x.equipo !== 2) bots.filter(o => o.equipo === x.equipo && o.rol === 'gregario' && Math.abs(o.d - x.d) < 120).forEach(o => o.esperaA = x);
      if (Math.abs(x.d - ruta.dist) < 5000) narrar('alta', ico + ' ' + txt + ' de ' + x.dorsal + ' ' + x.nombre + ' (' + (x.sigla || '') + ')' + (x.rol === 'lider' && x.equipo !== 2 ? ' · sus gregarios le esperan' : ''), 'inc' + x.dorsal); } }
  if (sesion.incid) { const q = sesion.incid.hasta - sesion.tTotal; if (sesion.incid.coche) sesion.incid.coche.d = ruta.dist - 7;
    if (q <= 0) { carrera.yoLatObj = sesion.incid.latAnt; quitarCoche(sesion.incid.coche); narrar('alta', sesion.incid.tipo === 'caida' ? '💪 Te levantas: ¡a volver al grupo!' : '✅ Arreglado: ¡a volver al grupo!', 'incFin'); sesion.incid = null; }
    else aviso3d(INC[sesion.incid.tipo][0] + ' ' + INC[sesion.incid.tipo][1] + ' · quedan ' + Math.ceil(q) + ' s', 1200); }
  for (const x of bots) { if (x.coche && !(x.parado > 0)) { quitarCoche(x.coche); x.coche = null; } if (x.recupera > 0) { x.recupera -= dt; if (bots.filter(o => o.equipo !== x.equipo && !o.llego && o.d - x.d > -5 && o.d - x.d < 40).length >= 4) x.recupera = 0; }   /* v155: ya ha cogido un grupo */
    if (x.esperaA && (!(x.esperaA.parado > 0) && !(x.esperaA.recupera > 0) || x.esperaA.llego)) x.esperaA = null; } }
function moverBot(b, dt, todos){
  if (b.d >= ruta.total) return;
  vientoCtx = vientoCara(b.d); try { moverBotCalc(b, dt, todos); } finally { vientoCtx = 0; } }
function moverBotCalc(b, dt, todos){
  if (b.parado > 0) { b.parado -= dt; if (b.parado <= 0 && b.rol === 'lider') b.recupera = 900; b.w = 0; if (b.caido && b.vCae > 0.3) { b.vCae = Math.min(b.vCae, 9) * Math.exp(-3.2 * dt); b.v = b.vCae; b.d += b.v * dt; } else b.v = 0; return; }
  const g = pendAplicada(b.d), F = b.ftp * (b.grupeta ? 1 : b.forma) * (b.fStam || 1), resta = dMeta() - b.d;
  if (b.llego) { b.w = F * 0.5; b.v = velocidadFisica(b.w, g, 0, b.q); if (b.dFin == null) { const k = rivales.lista.filter(r => r.tipo === 'bot' && r.dFin != null).length; b.dFin = Math.max(dMeta() + 2, ruta.total - 1 - (k % 40) * 1.3); } b.d = Math.max(b.d, Math.min(b.dFin, b.d + b.v * dt)); return; }   // pasada la meta, rueda suave   /* 22-dic: cada uno se para en su sitio, sin amontonarse */
  const baj = b.bajador || 1;   // v214
  let obj = g > 2 ? F * (b.perfil === 'escalador' ? 0.98 : 0.9) : g < -2 ? F * (pendReal(b.d) < -5 ? Math.max(0.35, 0.45 + 0.4 * (baj - 1)) : 0.45) : F * (b.perfil === 'rodador' ? 0.8 : 0.75);
  if (b.tren && b.ficha) { if ((b.fStam || 1) < 0.35 || b.wp < 0.12 * b.wpMax) { b.tren = false; b.noTira = 60; } else if (resta < 3200 || g > 2 || b.trenMio) obj = Math.max(obj, F * (g > 2 ? 1.05 : (b.trenMio && resta > 3200 ? 1.0 : 1.12))); }
  if (b.ficha && b.equipo === 2 && (b.conmigo || b.tirad || b.espera)) { obj = ordenEnBot(b, obj, F, g, resta); }
  if (b.vuelta > 0) b.vuelta -= dt;
  if (b.rueda > 0 && conOrden(b)) b.rueda = 0;
  if (b.rueda > 0) { b.rueda -= dt; const o = b.ruedaDe, od = o ? (o.yo ? ruta.dist : o.d) : null, gap = od != null ? od - b.d : 999;   // v216: a la rueda del que se fue
    if (!o || gap > 150 || gap < -20 || b.wp < 0.12 * b.wpMax || pendReal(b.d) < 1 || (o.llego)) b.rueda = 0;
    else { const vo = o.yo ? velocidadRuta() : (o.v || 0); obj = Math.max(obj, Math.min(F * 1.15, potenciaPara(gap > 3 ? vo * 1.06 + 0.2 : vo, g, gap > 3 ? 0.05 : 0.2, b.q))); } }
  if (b.abanico > 0 && conOrden(b)) b.abanico = 0;
  if (b.abanico > 0) { b.abanico -= dt; if (b.wp < 0.15 * b.wpMax) b.abanico = 0; else obj = Math.max(obj, F * 1.08); }   // v214: tirando en el abanico
  if (b.ficha && b.vGrupo && !b.escapado && !b.tren && !b.conmigo && !b.tirad && !b.espera && !(b.abanico > 0) && !(b.rueda > 0) && !(b.vuelta > 0) && !b.esperaA && resta > 1000 && velocidadFisica(obj, g, 0, b.q) > b.vGrupo) obj = Math.min(obj, potenciaPara(b.vGrupo, g, 0, b.q));   // v150: al ritmo del grupo
  if (b.ficha && carrera.metas && resta > 1500 && !b.cortado) { const mt = carrera.metas.find(x => x.d > b.d && x.tipo !== 'meta');   // v151: a por los puntos intermedios
    if (mt) { const dd = mt.d - b.d, va = mt.tipo === 'sprint' ? (b.perfil === 'sprinter' && b.rol !== 'gregario') || b.escapado : (b.perfil === 'escalador' && b.rol === 'outsider') || b.escapado;
      if (va && b.wp > 0.45 * b.wpMax && mt.pasados.length < 2) { if (mt.tipo === 'sprint' && dd < 260) obj = Math.max(obj, curvaPot(b, 15)); else if (mt.tipo === 'puerto' && dd < 350) obj = Math.max(obj, curvaPot(b, 40)); } } }
  /* 12-dic (Carlos): relevos en carrera contigo: en su turno tira delante; el que ahorra va a rueda sin tirar; el que ayuda a cazar a tu equipo tira */
  if (b.relT > 0 && !(b.ataque > 0)) { b.relT -= dt; if ((b.fStam || 1) < 0.4 || b.wp < 0.12 * b.wpMax) { b.relT = 0; b.relC = 'ahorra'; if (Math.abs(b.d - ruta.dist) < 200) narrar('media', '😮‍💨 ' + b.nombre + ' ya no puede dar relevos', 'relNo' + b.dorsal); } else obj = Math.max(obj, F * (g > 2 ? 0.98 : 0.92)); }
  else if (b.relC === 'ahorra' && carrera.rc && carrera.rc.on && !(b.ataque > 0) && resta > 1500) obj = Math.min(obj, F * 0.75);
  if (b.ayudaCaza > 0 && !(b.ataque > 0)) { b.ayudaCaza -= dt; if ((b.fStam || 1) < 0.4 || b.wp < 0.12 * b.wpMax) b.ayudaCaza = 0; else obj = Math.max(obj, F * (g > 2 ? 0.95 : 0.9)); }
  // escapada: en un grupo pequeño con hueco por detrás, ritmo alto y relevos (el de cabeza tira y se aparta)
  if (b.noTira > 0) b.noTira -= dt;
  if (b.escapado) { obj = Math.max(obj, F * (b.noTira > 0 ? 0.72 : 0.9)); if (b.enCabeza) { b.turno = (b.turno || 0) + dt; if (b.turno > 35 && !b.aparta) { b.aparta = 8; b.turno = 0; } } else b.turno = 0; }
  if (b.aparta > 0) { b.aparta -= dt; obj = F * 0.6; }
  // sale a tu rueda si atacas
  if (b.persigue > 0) { b.persigue -= dt; if (ruta.dist - b.d > 2.5) obj = Math.max(obj, F * 1.25); }
  // v214: ataque en bajada: los buenos bajadores con fuerzas, en una bajada larga con curvas
  if (!(b.ataque > 0) && b.ficha && !conOrden(b) && pendReal(b.d) < -4 && baj >= 1.08 && b.wp > 0.6 * b.wpMax && resta > 3000 && !b.cortado && !b.escapado && pendReal(b.d + 600) < -4 && curvaDelante(b.d, 1500) && !(carrera.tAtB > sesion.tTotal) && Math.random() < dt / 600 * (0.4 + (b.agresividad || 0.4))) { carrera.tAtB = sesion.tTotal + 90;   // como mucho uno cada minuto y medio
    b.ataque = 40 + Math.random() * 40; b.ataqueBajada = true; b.nAtB = (b.nAtB || 0) + 1; if (Math.abs(b.d - ruta.dist) < 500 || b.rol === 'lider' || sesion.espect) narrar('alta', '⬇️ ¡' + b.nombre + ' ataca en la bajada! Es de los que mejor bajan y arriesga en las curvas', 'atB' + b.dorsal); }
  if (b.ataque > 0) { b.ataque -= dt; obj = F * (b.ataqueBajada && pendReal(b.d) < -3 ? 0.9 : b.perfil === 'sprinter' ? 1.3 : 1.2); if (b.ataque <= 0) b.ataqueBajada = false; }
  else if (b.wp > 0.7 * b.wpMax && resta > 1500 && Math.random() < dt / (g > 3 && b.perfil === 'escalador' ? 260 : g > 3 ? 900 : 2400) * (b.ficha ? (0.3 + (b.agresividad || 0.4)) * (b.d / Math.max(1, dMeta()) < 0.6 ? 0 : 1) * (b.fStam < 0.97 ? 0.5 : 1) * Math.min(1, 8 / Math.max(1, rivales.lista.length)) : 1)) {   // v150: los ataques son del pelotón, no de cada uno (con 48 bots no sale uno por minuto)
    b.ataque = 25 + Math.random() * 30; if (Math.abs(b.d - ruta.dist) < 300 && sesion.tTotal > 30) narrar('alta', frase('ataque', { n: b.nombre }), 'at' + b.nombre); }
  // cabeza de grupo con alguien escapado delante (30–300 m): tira para cazarle mientras le quede reserva
  if (!(b.ataque > 0) && b.wp > 0.5 * b.wpMax && !b.cerca.some(o => o.d - b.d > 0.3 && o.d - b.d < 3)) {
    let esc = null; for (const o of b.lejanos || []) if (o.d - b.d >= 30 && o.d - b.d < 300) { esc = o; break; }
    if (esc && (!b.ficha || b.tirando)) obj = Math.max(obj, F * (b.ficha ? (g > 2 ? 0.95 : 0.9) : (g > 2 ? 1.0 : 0.92))); }   // v151: con fichas, persigue quien manda la pizarra
  if (b.ficha && b.tirando && carrera.tac && carrera.tac.vCaza && !(b.ataque > 0)) obj = Math.max(obj, Math.min(F * (g > 2.5 ? 0.95 : 1.05), potenciaPara(carrera.tac.vCaza, g, 0, b.q)));   // v162: a cualquier distancia
  // final: último km fuerte; el sprint lo lanzan los esprínters a 300 m y el resto a 200 m, con lo que dé su curva de 15 s
  if (resta < 1000) obj = Math.max(obj, F * 1.05); if (resta < (b.lanzado ? 250 : b.perfil === 'sprinter' ? 300 : 200)) obj = curvaPot(b, 15);
  if (b.vacia) obj = Math.min(obj, F * 0.85);
  const reb = rebufoEn(b.d, todos, b.lat, b.nGrupo > 1 ? Math.round((b.fGrupo || 0) * (b.nGrupo - 1)) : null); let v = velocidadFisica(obj, g, reb, b.q), w = obj;
  // a rueda: con alguien a menos de 3 m va a su velocidad (sin pasarle, salvo ataque o sprint) mientras los vatios le lleguen;
  // con un hueco de menos de 30 m aprieta para cerrarlo si le queda reserva
  if (resta > 1000 || !(b.ataque > 0)) { let pegado = null, hueco = null;
    const solo = velocidadFisica(obj, g, 0, b.q);   // a rueda solo si el de delante lleva al menos su ritmo; si va más lento, le pasa y tira él
    for (const o of b.cerca) { const gap = o.d - b.d; if (gap > 0.3 && gap < 3 && !(o.aparta > 0) && o.tipo !== 'liebre' && ((o.v || 0) >= solo * 0.97 || (b.vGrupo && (o.v || 0) >= b.vGrupo * 0.95)) && (!pegado || o.d < pegado.d)) pegado = o; }
    if (!pegado) for (const o of b.cercaLejos) { const gap = o.d - b.d; if (gap >= 3 && gap < 30 && o.tipo !== 'liebre' && (!hueco || o.d < hueco.d)) hueco = o; }
    const tope = b.vacia ? F * 0.85 : b.wp > 0.15 * b.wpMax ? F * 1.15 : F * 0.95;
    if (pegado && pegado.v > 0 && !(b.ataque > 0)) { const wr = potenciaPara(pegado.v, g, reb, b.q);
      if (wr <= tope) { v = pegado.v; w = wr; } else { w = tope; v = velocidadFisica(w, g, reb, b.q); } }
    else if (hueco && hueco.v > 0 && !(b.ataque > 0) && v <= hueco.v * 1.04 && b.wp > 0.3 * b.wpMax) { w = Math.max(w, Math.min(tope, potenciaPara(hueco.v * 1.06, g, reb, b.q))); v = velocidadFisica(w, g, reb, b.q); } }
  // techo de su curva según cuánto lleva por encima de su FTP, y reserva W′ balance
  b.esf = w > F ? b.esf + dt : 0; const techoC = curvaPot(b, Math.max(5, b.esf)); if (w > techoC) { w = techoC; v = velocidadFisica(w, g, reb, b.q); }
  pasoReserva(b, w, F, dt);
  if (b.ficha) { const r = w / Math.max(1, b.ftp * b.forma); b.stam = Math.max(0, b.stam - dt * (Math.max(0, r - 0.6) * 3e-4 + Math.max(0, r - 1) * 1e-3 + (b.tirando && carrera.tac && carrera.tac.m > 1 ? 1.5e-4 : 0)) / (b.fondo || 1)); b.fStam = (b.stam < 0.5 ? 1 - 0.25 * (0.5 - b.stam) : 1) * nutriBot(b, w, F, g, resta, dt); }   // v213: × glucógeno (pájara 0,65)
  if (b.reviento) { b.reviento = false; if (Math.abs(b.d - ruta.dist) < 80 && sesion.tTotal > 30) narrar('baja', frase('revienta', { n: b.nombre }), 'rev' + b.nombre); }
  if (neutralizada()) { const vy = velocidadRuta(), tope = b.d > ruta.dist + 3 ? Math.max(1.2, vy - 0.3) : Math.max(1.5, vy + 0.6); /* delante de ti no se va; detrás, se junta */ if (v > tope) { v = tope; w = potenciaPara(v, g, reb, b.q); } }   // salida neutralizada: arrancáis juntos
  if (b.esperaA && !neutralizada()) { const L = b.esperaA, gp = L.d - b.d;   // v155: gregarios que esperan a su líder parado
    if (gp < -12 && L.parado > 0) { v = Math.min(v, gp < -40 ? 0 : 1.5); w = 0; }   // se paran con él
    else if (gp <= -8) { v = Math.max(1.5, (L.v || 1) * (gp < -40 ? 0.6 : 0.9)); w = potenciaPara(v, g, 0, b.q); }   // se les queda: le recogen
    else if (gp < 3) { const vt = velocidadFisica(F * (g > 2 ? 0.95 : 1.0), g, reb, b.q) * (L.recupera > 0 ? 1.03 : 1); if (vt > v) { v = vt; w = potenciaPara(v, g, reb, b.q); } L.vuelta = 6; } }
  if (b.recupera > 0 && !neutralizada()) { const vt = velocidadFisica(F * 0.95, g, Math.max(reb, 0.25), b.q) * 1.03; if (vt > v) { v = vt; w = potenciaPara(v, g, Math.max(reb, 0.25), b.q); } b.vuelta = 6; }   // el líder, a rueda de los suyos y del coche   // a su rueda: tiran fuerte para devolverle al grupo
  if (b.ficha && (b.equipo === 2 || b.tren) && !neutralizada()) {   // v154: la orden (y el tren) manda sobre «ir a rueda»
    const gapYo = ruta.dist - b.d, vYo = Math.max(1, velocidadRuta() || 1);
    if (b.espera && gapYo < -20) { v = Math.min(v, velocidadFisica(F * 0.35, g, 0, b.q), Math.max(1.5, vYo * 0.75)); w = potenciaPara(v, g, 0, b.q); }   // v217: siempre más despacio que tú (bajando también), para que llegues
    else if (b.espera && gapYo < 3) { v = Math.max(1.5, vYo + Math.max(-1.5, Math.min(1.5, (1.5 + gapYo) * 0.25))); w = potenciaPara(v, g, 0, b.q); }   // 1,5 m delante de ti: te hacen de liebre
    else if ((b.tirad || b.tren) && !(b.ataque > 0)) { const vt = velocidadFisica(F * (b.tren ? (g > 2 ? 1.05 : (b.trenMio && resta > 3200 ? 1.0 : 1.12)) : (g > 2 ? 1.0 : 0.95)), g, reb, b.q); if (vt > v) { v = vt; w = potenciaPara(v, g, reb, b.q); } }
    else if (b.conmigo && gapYo > 2 && !b.vacia) { const vm = velocidadFisica(Math.min(F * 1.18, curvaPot(b, Math.max(5, b.esf))), g, reb, b.q); if (vm > v) { v = vm; w = potenciaPara(v, g, reb, b.q); } } }
  // v211 latigazo: se frena para entrar en la curva (los de cola algo más: el acordeón); al salir, los de atrás aprietan para cerrar el hueco
  if (!b.grupeta && !neutralizada() && b.lat != null && !conOrden(b)) { let C = curvaDelante(b.d, 120); const fg = b.fGrupo || 0; if (C && C.giro < 80) C = null;   /* v311 (Carlos: «todo el pelotón tiene que frenar»): frenan en todas las curvas peligrosas, no solo en horquillas */   // v214: en llano solo frenan horquillas y rotondas; bajando, todas las curvas
    if (pendReal(b.d) < -5) { const vTope = (window.BAJADA_REAL === false ? 16.5 : 20) * Math.pow(baj, 1.5); if (v > vTope) { v = vTope; w = Math.min(w, potenciaPara(v, g, reb, b.q)); } }   // v214: recta de bajada: el mal bajador frena antes
    if (C) { const vc = C.vMax * (llueve() ? 0.8 : 1) * (pendReal(C.d) < -4 ? baj : 1) * (1 - 0.04 * fg), dist = Math.max(0, C.d - b.d - 5), vl = Math.sqrt(vc * vc + 2 * 2.5 * dist); if (v > vl) { if (v > vl + 0.5) b.frenoCurva = true; v = vl; w = Math.min(w, potenciaPara(v, g, reb, b.q)); } if (dist < 5 && b.frenoCurva && !(b.latigo > 0)) { b.frenoCurva = false; b.latigo = 14; b.nLatigos = (b.nLatigos || 0) + 1; }
      /* v311: de vez en cuando alguno se va al suelo, más con lluvia y bajando */
      if (dist < 5 && b.curvaVista !== C.d && !(b.parado > 0) && !b.llego) { b.curvaVista = C.d; const fV = Math.max(0, Math.min(1, (v / Math.max(1, vc) - 0.7) / 0.3)), pC = fV * (llueve() ? 0.004 : 0.0015)   /* v342: con lluvia salían ~10 caídas en 44 km (Lozoya, 36 bots); ahora ~3 */ * (pendReal(C.d) < -4 ? 2 : 1) * (C.giro >= 150 ? 1.5 : 1);   /* v322 (Carlos: «se han caído subiendo la cuesta de Casas Altas»): el riesgo depende de lo cerca que vaya del límite de la curva; por debajo del 70 %, ninguno */ if (Math.random() < pC) { b.parado = b.parado0 = 8 + Math.random() * 10; b.caido = true; b.vCae = b.v || v; if (Math.abs(b.d - ruta.dist) < 5000) narrar('alta', '🤕 ¡Caída de ' + (b.dorsal ? b.dorsal + ' ' : '') + b.nombre + '!' + (llueve() ? ' ' + mayus(firmeMojado(b.d)) + ' no perdona' : ' Se le ha ido la rueda en la curva'), 'caida' + b.dorsal); } } }
    if (b.latigo > 0) { b.latigo -= dt; let del = null; for (const o of (b.cercaLejos || [])) { const gp = o.d - b.d; if (gp > 2.5 && gp < 30 && !(o.ataque > 0) && (!del || o.d < del.d)) del = o; }
      if (del && b.wp > 0.05 * b.wpMax) { const vd = (del.yo ? velocidadRuta() : del.v) || 0, wt = Math.min(F * 1.35, potenciaPara(vd * 1.12 + 0.4, g, reb, b.q)); if (wt > w) { w = wt; v = velocidadFisica(w, g, reb, b.q); b.latigoW = (b.latigoW || 0) + dt; } } }
    // pelea por colocarse: antes de una curva cerrada, del pie de una subida o en los 3 últimos km, los de atrás con fuerzas suben puestos
    if (!(b.latigo > 0) && fg > 0.45 && (b.nGrupo || 0) >= 6 && b.wp > 0.5 * b.wpMax && !b.cortado) { const Cc = curvaDelante(b.d, 450), clave = (Cc && Cc.giro >= 80 && Cc.d - b.d > 120) || (resta < 3000 && resta > 400) || (pendAplicada(b.d + 400) > 5 && g < 3);
      if (clave) { const vt = Math.min(velocidadFisica(F * 1.05, g, reb, b.q), v * 1.04 + 0.15); if (vt > v) { v = vt; w = potenciaPara(v, g, reb, b.q); if (!(b.colocarse > 0)) b.nColocarse = (b.nColocarse || 0) + 1; b.colocarse = 2; } } }
    if (b.colocarse > 0) b.colocarse -= dt; }
  // v211: en tu carril, como mucho hasta el hueco de la forma del pelotón; con pocos carriles (rápido) eso alarga el grupo
  // v214: quitado el «hueco mínimo» de v211 (solo frenaba y partía el pelotón en trocitos). El globo / fila lo da el número de carriles.
  // v213: comiendo no responde. Si llega un acelerón: corta la toma (más los agresivos, los líderes y el que ataca) o sigue comiendo al 90 % y pierde la rueda
  if (b.gl && b.gl.toma && w > 1.02 * F) { const T = b.gl.toma; if (T.decide == null) T.decide = b.ataque > 0 || Math.random() < 0.3 + 0.4 * (b.agresividad || 0.5) + (b.rol === 'lider' ? 0.15 : 0) ? 'corta' : 'sigue';
    if (T.decide === 'corta') cortarToma(b.gl); else { w = Math.min(w, 0.9 * F); v = velocidadFisica(w, g, reb, b.q); } }
  if (window.BAJADA_REAL !== false && b.v > 3 && v > b.v && pendReal(b.d) < -2) v = Math.min(v, b.v + (0.8 + 9.81 * -pendReal(b.d) / 100) * dt);   /* 22-dic: igual que tú, bajando cogen velocidad poco a poco */
  b.w = w; b.v = v; b.d = Math.min(ruta.total, b.d + v * dt);
  if (b.d >= dMeta() && !b.llego) { b.llego = true; b.tLlegada = sesion.tTotal; if (b.neutralRef) { const tr = b.neutralRef === 'yo' ? sesion.tLlegada : (b.neutralRef.llego ? b.neutralRef.tLlegada : null); if (tr != null) b.tLlegada = Math.min(b.tLlegada, tr); }
    const ant = rivales.lista.filter(r => r.tipo === 'bot' && r.llego).length + (ruta.dist >= dMeta() ? 1 : 0);
    if (ant === 1) narrar('alta', frase('gana', { n: b.nombre, t: hms(b.tLlegada) }), 'gana'); } }
// ===================== la carrera vista desde fuera (20-nov): grupos, marcador, mapa, radar y narración de lo que pasa =====================
// Grupos como en la tele: entre dos corredores seguidos hay corte si les separan 2 s o más (distancia / velocidad del de detrás)
function calcularGrupos(){ const yo = { yo: true, nombre: 'Tú', d: ruta.dist, v: Math.max(1, velocidadRuta() || 1) }, S = sesion.espect ? espSeguido() : null;
  const todos = [...(S ? [] : [yo]), ...rivales.lista.filter(r => r.tipo === 'bot' && !r.llego)].sort((a, b) => b.d - a.d), G = [];
  for (const x of todos) { const g = G[G.length - 1], prev = g && g.m[g.m.length - 1], hueco = prev ? (prev.d - x.d) / Math.max(2, x.v || 2) : 0;
    if (g && hueco < 2) g.m.push(x); else G.push({ m: [x], huecoDelante: hueco }); }
  G.forEach(g => { g.cab = g.m[0]; g.n = g.m.length; g.yo = S ? g.m.includes(S) : g.m.some(x => x.yo); g.v = Math.max(2, ...g.m.map(x => x.v || 2)); g.clave = g.cab.nombre; });
  // tiempo de cada grupo respecto al tuyo (positivo = va delante)
  let iy = G.findIndex(g => g.yo); if (iy < 0) { iy = 0; if (G[0]) G[0].yo = true; }
  /* v252 (Carlos: «la clasificación y lo de ver grupos tampoco coincide»): el tiempo entre grupos era metros / velocidad de ahora; ahora es el tiempo real
     (cuánto hace que pasó el de delante por donde va el de detrás), el mismo cálculo que la clasificación */
  const conPasos = x => x.yo ? Object.assign({}, x, { pasos: carrera.pasosYo, llego: false }) : x;
  G.forEach((g, i) => { let t = null; try { const A = conPasos(g.cab), B = conPasos(G[iy].cab); t = A.d >= B.d ? difTiempo(B, A) : (difTiempo(A, B) == null ? null : -difTiempo(A, B)); } catch(e) {}
    g.dif = t != null && isFinite(t) ? t : (g.cab.d - G[iy].cab.d) / Math.max(2, G[iy].v); g.i = i; });
  return { G, iy }; }
const VIG = { t: 0, hist: {}, esc: null, nGrandes: 0, enCabeza: 0, quedan: {}, avisos500: {}, mapa: null, ultTranq: 0, miGrupo: new Set() };
function vigilarCarrera(dt){
  const bots = rivales.lista.filter(r => r.tipo === 'bot'); if (!bots.length || !sesion.corriendo) return; const grupeta = !!bots[0].grupeta;
  VIG.t += dt; if (VIG.t < 2) return; const paso = VIG.t; VIG.t = 0;
  const { G, iy } = calcularGrupos(); VIG.G = G; VIG.iy = iy; const ahora = sesion.tTotal;
  // tendencia: cómo era la diferencia hace 30 s
  for (const g of G) { const h = VIG.hist[g.clave] || (VIG.hist[g.clave] = []); h.push([ahora, g.dif]); while (h.length && ahora - h[0][0] > 45) h.shift(); const ant = h.find(e => ahora - e[0] <= 32 && ahora - e[0] >= 26) || h[0]; g.tend = Math.abs(g.dif) - Math.abs(ant[1]); }
  // escapada: grupo pequeño por delante del grupo más grande, con 8 s o más
  if (!G.length) return;   // v162: ya han llegado todos
  const iMax = G.reduce((m, g, i) => g.n > G[m].n ? i : m, 0), pelo = G[iMax], esc = !grupeta && iMax > 0 && G[0].n <= 6 && (G[0].dif - pelo.dif) >= 8 ? G[0] : null;   /* v400e (Carlos: «el tiempo de escapada no coincide lo que dice narrador y el cuadro de puesto»): el mismo tiempo real que el cuadro, no metros / velocidad del momento */
  const fmt = t => hms(Math.round(Math.abs(t))), nombres = g => g.m.map(x => x.yo ? 'tú' : x.nombre).join(', ');
  // (solo cuenta lo que dura: una escapada o un corte se anuncian si siguen ahí al menos 10 s)
  if (esc) { const t = esc.dif - pelo.dif; VIG.escVista = (VIG.escVista || 0) + paso; VIG.sinEsc = 0;
    if (!VIG.esc && VIG.escVista >= 20) { VIG.esc = { tUlt: t, dUlt: esc.cab.d }; narrar('media', frase(esc.n === 1 && esc.m[0] && esc.m[0].yo ? 'escapadaYo' : esc.n === 1 ? 'escapada1' : 'escapada', { k: esc.n, l: nombres(esc), t: fmt(t), n: nombres(esc) }), 'esc'); }
    else if (VIG.esc && esc.cab.d - VIG.esc.dUlt > 2000) { const a = VIG.esc.tUlt; narrar('media', frase(t > a + 3 ? 'sube' : t < a - 3 ? 'baja' : 'mantiene', { t: fmt(t), a: fmt(a) }), 'evo'); VIG.esc.tUlt = t; VIG.esc.dUlt = esc.cab.d; } }
  else { VIG.escVista = 0; VIG.sinEsc = (VIG.sinEsc || 0) + paso; if (VIG.esc && VIG.sinEsc >= 10) { narrar('alta', frase('caza'), 'caza'); VIG.esc = null; } }
  // cortes: el grupo más grande pierde 3 o más corredores y delante queda un grupo de 4 o más (como mucho uno cada 2 min)
  if (!grupeta && dMeta() - ruta.dist > 1000 && VIG.peloN && pelo.n <= VIG.peloN - 3 && G.some(g => g.i < iMax && g.n >= 4) && ahora > 60 && ahora - (VIG.tCorte || -1e9) > 240) { VIG.tCorte = ahora;   /* 11-dic: como mucho uno cada 4 min (antes 2: tres en 3 km) */ narrar('media', frase('corte', { k: G.find(g => g.i < iMax && g.n >= 4).n }), 'corte'); }
  VIG.peloN = Math.max(pelo.n, (VIG.peloN || 0) * 0.9);
  // descolgados de tu grupo: alguien que llevaba al menos 30 s contigo y se queda; como mucho uno cada 30 s
  const mio = G[iy], ahoraEn = new Set(mio.m.filter(x => !x.yo).map(x => x.nombre)); VIG.conmigo = VIG.conmigo || {};
  for (const nmb of ahoraEn) VIG.conmigo[nmb] = (VIG.conmigo[nmb] || 0) + paso;
  for (const nmb in VIG.conmigo) if (!ahoraEn.has(nmb)) { const b = bots.find(x => x.nombre === nmb);
    if (!grupeta && VIG.conmigo[nmb] >= 30 && b && b.d < ruta.dist - 10 && ahora > 60 && ahora - (VIG.tDesc || -1e9) > 30) { VIG.tDesc = ahora; narrar('baja', frase('descolgado', { n: nmb }), 'desc' + nmb); }
    delete VIG.conmigo[nmb]; }
  // distancias a meta
  const resta = dMeta() - ruta.dist;
  for (const k of [10, 5, 3, 2]) if (resta < k * 1000 && resta > k * 1000 - 400 && !VIG.quedan[k] && ruta.total > k * 1000 + 1500) { VIG.quedan[k] = 1; narrar('media', frase('quedan', { k }), 'q' + k); }
  if (resta < 1000 && resta > 700 && !VIG.quedan[1]) { VIG.quedan[1] = 1; narrar('alta', frase('ultimoKm'), 'uk'); }
  if (resta < 320 && resta > 150 && !VIG.quedan[0.3]) { VIG.quedan[0.3] = 1; narrar('alta', frase('m300'), 'm300'); }
  // puertos y metas volantes a 500 m
  for (const m of carrera.metas) if (m.tipo !== 'meta' && m.d - ruta.dist < 520 && m.d - ruta.dist > 300 && !VIG.avisos500[m.d]) { VIG.avisos500[m.d] = 1;
    const C = clasificacion(), rey = C.reduce((a, x) => (x.mont || 0) > (a.mont || 0) ? x : a, C[0]);
    narrar('alta', m.tipo === 'puerto' ? (rey.mont ? frase('puerto500', { n: rey.yo ? 'tú' : rey.nombre }) : '⛰ Alto a 500 metros: primeros puntos de montaña en juego') : frase('volante500'), 'a500' + m.d); }
  // tu sitio: mucho rato en cabeza, o colgando de la cola
  const pos = mio.m.findIndex(x => x.yo); if (pos === 0 && mio.n >= 3) { VIG.enCabeza += paso * Math.max(1, velocidadRuta()); if (VIG.enCabeza > 2000) { comentar('media', frase('cabeza'), 'cabeza', 240000); VIG.enCabeza = -4000; } } else if (VIG.enCabeza > 0) VIG.enCabeza = 0;
  if (pos === mio.n - 1 && mio.n >= 4 && mio.m[pos - 1].d - ruta.dist > 4) comentar('media', frase('cola'), 'cola', 240000);
  // si no pasa nada en mucho rato
  if (Date.now() - NARR.ultimaAlguna > 150000 && Date.now() - VIG.ultTranq > 150000) { VIG.ultTranq = Date.now(); if (Date.now() - (VIG.ultTranqN || 0) > 480000) { VIG.ultTranqN = Date.now(); narrar('baja', frase('tranquilo'), 'tranq'); } else { try { comentarioPara('tranq', '', 'baja'); } catch(e) {} } }   /* v156: en la calma habla Marga; Andrés solo cada 8 min */
  pintarMarcador(); pintarBocadillos(); }
function arrancarVigilancia(){ Object.assign(VIG, { t: 0, hist: {}, esc: null, escVista: 0, sinEsc: 0, peloN: 0, tCorte: null, tDesc: null, conmigo: {}, nGrandes: 0, enCabeza: 0, quedan: {}, avisos500: {}, ultTranq: Date.now(), miGrupo: new Set(), G: null });
  const M = $('marcador'); if (M) M.hidden = true; if (VIG.mapa && mapa.m) { mapa.m.removeLayer(VIG.mapa); VIG.mapa = null; } }
// marcador arriba a la izquierda: los 4 grupos más cercanos al tuyo, más la cabeza si no está entre ellos
function pintarMarcador(){ const M = $('marcador'); if (!M) return; if (M.parentNode !== document.body) document.body.appendChild(M);
  const G = VIG.G; if (!G || !sesion.corriendo) { M.hidden = true; return; } M.hidden = false; if (!M.dataset.movido) M.style.top = (innerHeight <= 900 || innerWidth <= 1500 ? 52 : 58) + 'px';
  const iy = VIG.iy, idx = G.map((g, i) => i).sort((a, b) => Math.abs(a - iy) - Math.abs(b - iy)).slice(0, 4).sort((a, b) => a - b);
  const fmt = t => (t >= 0 ? '+' : '−') + hms(Math.round(Math.abs(t))), flecha = g => g.yo ? '' : g.tend > 1.5 ? ' <span class="tf">↗</span>' : g.tend < -1.5 ? ' <span class="tb">↘</span>' : '';
  const nom = g => g.n <= 3 ? g.m.map(x => x.yo ? 'Tú' : x.nombre).join(', ') : '';
  const fila = (g, cab) => '<div class="g' + (g.yo ? ' yo' : '') + '"><span class="dt">' + (g.yo ? '—' : (g.dif > 0 ? '▲ ' : '▼ ') + hms(Math.round(Math.abs(g.dif)))) + flecha(g) + '</span><span class="nm">' + (cab ? 'Cabeza' : g.yo ? 'Tu grupo' : g.i === 0 ? 'Cabeza' : g.n >= 6 && g.i > iy ? 'Pelotón' : 'Grupo') + ' (' + g.n + ')' + (nom(g) ? ' <small>' + nom(g) + '</small>' : '') + '</span></div>';
  let html = '<div class="t">🏁 SITUACIÓN DE CARRERA</div>';
  if (G.length === 1) html += '<div class="g yo"><span class="dt">—</span><span class="nm">' + (rivales.lista.some(r => r.grupeta) ? 'Grupeta' : 'Pelotón compacto') + ' (' + G[0].n + ')</span></div>';
  else { if (!idx.includes(0)) html += '<div class="g cabz"><span class="dt">▲ ' + hms(Math.round(Math.abs(G[0].dif))) + '</span><span class="nm">Cabeza: ' + G[0].m.slice(0, 2).map(x => x.yo ? 'Tú' : x.nombre).join(', ') + (G[0].n > 2 ? '…' : '') + '</span></div>';
    for (const i of idx) html += fila(G[i], false); }
  M.innerHTML = html; }
// en el mapa: un bocadillo por grupo (no el tuyo) con el tiempo respecto a ti y cuántos son
function pintarBocadillos(){ if (!mapa.m || !VIG.G) return; if (VIG.mapa) mapa.m.removeLayer(VIG.mapa); VIG.mapa = L.layerGroup().addTo(mapa.m);
  for (const g of VIG.G) { if (g.yo) continue; const p = puntoEn(Math.min(ruta.total, g.cab.d));
    L.circleMarker([p.lat, p.lon], { radius: 4, color: '#ffd33d', weight: 1, fillOpacity: 0.9 }).bindTooltip((g.dif > 0 ? '▲ ' : '▼ ') + hms(Math.round(Math.abs(g.dif))) + ' · ' + g.n, { permanent: true, direction: 'top', className: 'bocaGrupo', offset: [0, -4] }).addTo(VIG.mapa); } }
// radar de tu grupo: puntos de delante (derecha) a detrás (izquierda); tú en amarillo
function radarHtml(){ const G = VIG.G; if (!G || !G[VIG.iy]) return '';   /* v163: ya no queda nadie en carrera */ const W = 300, H = 34;
  // posiciones de este instante (el grupo se calcula cada 2 s, pero tú y ellos os movéis entre medias)
  const m = G[VIG.iy].m.map(x => ({ x, d: x.yo ? ruta.dist : x.d })).sort((a, b) => b.d - a.d), g = { m: m.map(e => Object.assign(Object.create(e.x), { d: e.d, yo: e.x.yo })) };
  const ds = m.map(e => e.d), dMax = Math.max(...ds), dMin = Math.min(...ds), span = Math.max(20, dMax - dMin), pos = g.m.findIndex(x => x.yo), n = g.m.length;
  const pts = g.m.map((x, k) => { const cx = 14 + (W - 40) * (x.d - (dMax - span)) / span, lat = x.yo ? (carrera.yoLat || 0) : (x.lat ?? 0), cy = H / 2 + Math.max(-12, Math.min(12, lat * 9));
    return x.yo ? '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="5.5" fill="#ffd33d"/>' : '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="3.6" fill="' + colorRes(x) + '" opacity=".9"/>'; }).join('');
  const sitio = n < 2 ? 'Solo' : pos === 0 ? 'En cabeza' : pos >= n - 2 && n >= 5 ? 'En cola' : 'En medio';
  const msg = n < 2 ? '' : pos === 0 ? '<span style="color:#f0883e">🌬️ sin rebufo, gastas más</span>' : sitio === 'En cola' && g.m[pos - 1].d - ruta.dist > 3 ? '<span style="color:#f85149">⚠ colgando: si se estira, te cortan</span>' : '<span style="color:#3fb950">🌀 bien colocado</span>';
  return '<div class="radar"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '"><rect x="0" y="0" width="' + W + '" height="' + H + '" rx="6" fill="#0d1117"/>' + pts
    + '<path d="M' + (W - 18) + ' ' + (H / 2) + ' l10 0 m-4 -4 l4 4 l-4 4" stroke="#6e7681" fill="none" stroke-width="1.5"/></svg><div class="rt">' + sitio + (n >= 2 ? ' · ' + (pos + 1) + 'º de ' + n : '') + ' ' + msg + '</div></div>'; }
function miReservaHtml(){ if (!miRes.wpMax || !sesion.corriendo) return ''; const r = Math.max(0, miRes.wp) / miRes.wpMax, c = colorRes(miRes);
  return '<div class="mires">🔋 Tu reserva <b style="color:' + c + '">' + (miRes.vacia ? '💥 vacía' : Math.round(r * 100) + ' %') + '</b><span class="bar"><i style="width:' + Math.round(r * 100) + '%;background:' + c + '"></i></span></div>'; }

// ===================== v213 · glucógeno, comida y bebida (Carlos, 23-nov: «alimentación, bebida en ruta y barra de glucógeno y cómo afecta a los bots») =====================
// El glucógeno baja con el trabajo: gramos de hidrato = kJ de trabajo / 24 % de rendimiento × parte que sale de hidratos (25 % muy suave … 100 % por encima del FTP) / 17 kJ por gramo.
// Depósito: 5,5 g por kg de peso (Carlos ≈ 80 kg → 440 g). Lo que comes pasa primero al estómago y se absorbe poco a poco (como mucho 90 g/h entre todo).
// Por debajo del 25 % las piernas van vacías (cada vez cuesta más pasar del FTP); por debajo del 8 % → PÁJARA: por encima del 65 % del FTP solo rinde un cuarto de lo que metes,
// hasta que vuelves al 15 % y han pasado al menos 3 minutos. Solo en rutas y carreras (no en sesiones .zwo).
const NUTRI = { gKg: 5.5, eff: 0.24, kJg: 17, absMax: 1.5 / 60, aviso: 0.25, pajara: 0.08, salir: 0.15, minPaj: 180 };
// Carlos (23-nov, 08:34): opcional al definir la carrera, como el viento; nunca en libre, con liebre, sesión .zwo ni grupeta.
// Cada toma dura unos segundos (dur) y mientras tanto no respondes: si aprietas (más del 105 % del FTP 2 s), se corta y solo cuenta lo tomado.
const ALIM = { trago: { g: 8, vel: 1.2 / 60, dur: 4, ico: '🧴', txt: 'trago de isotónica' }, barrita: { g: 25, vel: 0.6 / 60, dur: 25, ico: '🍫', txt: 'barrita' }, gel: { g: 22, vel: 2.2 / 60, dur: 8, ico: '⚡', txt: 'gel' } };
function comidaActiva(){ const c = carreraConf(); return !!(ruta.activa && c.activa && c.tipo === 'carrera' && c.comida); }
const DESPENSA = () => ({ trago: 12, barrita: 2, gel: 2 });   // 2 bidones de 6 tragos, 2 barritas, 2 geles
function fracHidrato(r){ return Math.max(0.25, Math.min(1, 0.25 + 0.75 * (r - 0.3) / 0.75)); }
function gastoGluc(w, ftp, dt){ return w > 0 ? w * dt / NUTRI.eff / 1000 * fracHidrato(w / Math.max(50, ftp)) / NUTRI.kJg : 0; }
function nuevoGluc(kg){ const C = NUTRI.gKg * kg; return { C, g: C, estom: [], desp: DESPENSA(), comidos: { trago: 0, barrita: 0, gel: 0 }, paj: false, tPaj: 0, nPaj: 0, avit: 0, tAlto: 0 }; }
function absorber(o, dt){ let cap = NUTRI.absMax * dt, tot = 0; o.estom.sort((a, b) => b.vel - a.vel);
  for (const e of o.estom) { const x = Math.min(e.g, e.vel * dt, cap - tot); if (x <= 0) continue; e.g -= x; tot += x; }
  o.estom = o.estom.filter(e => e.g > 0.01); o.g = Math.min(o.C, o.g + tot); }
function pasoGluc(o, w, ftp, dt){ o.g = Math.max(0, o.g - gastoGluc(w, ftp, dt)); o.fin = pasoToma(o, dt); absorber(o, dt); const f = o.g / o.C;
  if (!o.paj && f < NUTRI.pajara) { o.paj = true; o.tPaj = 0; o.nPaj++; } else if (o.paj) { o.tPaj += dt; if (f > NUTRI.salir && o.tPaj > NUTRI.minPaj) o.paj = false; }
  if (w > ftp) o.tAlto += dt; return f; }
// techo: lo que rinde tu potencia según el glucógeno (pasado el techo, solo cuenta un cuarto)
function techoGluc(o, ftp){ if (!o) return Infinity; const f = o.g / o.C; if (o.paj) return 0.65 * ftp; if (f >= NUTRI.aviso) return Infinity; return ftp * (1 + 0.5 * (f - NUTRI.pajara) / (NUTRI.aviso - NUTRI.pajara)); }
function wConGluc(o, w, ftp){ const T = techoGluc(o, ftp); return w <= T ? w : T + 0.25 * (w - T); }
// el factor de fuerza de un bot (multiplica su FTP, como el cansancio): 1 lleno, ~0,85 con piernas vacías, 0,65 en pájara
function fuerzaGluc(o){ if (!o) return 1; const f = o.g / o.C; return o.paj ? 0.65 : f >= NUTRI.aviso ? 1 : 0.85 + 0.15 * (f - NUTRI.pajara) / (NUTRI.aviso - NUTRI.pajara); }
function comer(o, que){ if (!o.desp[que] || o.toma) return false; o.desp[que]--; o.toma = { que, t: 0, dur: ALIM[que].dur * (0.9 + 0.2 * Math.random()), g: 0, alto: 0 }; return true; }
function pasoToma(o, dt){ const T = o.toma; if (!T) return; const A = ALIM[T.que], x = Math.min(A.g - T.g, A.g * dt / T.dur); T.t += dt; T.g += x; o.estom.push({ g: x, vel: A.vel, que: T.que });
  if (T.t >= T.dur) { o.comidos[T.que]++; o.toma = null; return 'ok'; } }
function cortarToma(o){ const T = o.toma; if (!T) return 0; o.toma = null; o.cortadas = (o.cortadas || 0) + 1; o.tUlt = Math.min(o.tUlt || 0, 600); return Math.round(T.g); }
function avituallar(o){ o.desp.trago += 6; o.desp.barrita += 1; o.desp.gel += 1; o.avit++; }
const AVIT = [0.45, 0.75];   // zonas de avituallamiento en rutas de más de 50 km

// --- tú ---
const glu = { o: null, ses: null, tU: 0, avisos: {}, tBarrita: 0, ultD: 0 };
function glucActivo(){ return !!(sesion.corriendo && !sesion.espect && !sesion.zwoRuta && !(sesion.bloques && sesion.bloques.some(x => !x.libre)) && comidaActiva()); }
function glucYo(){ if (!glucActivo()) return null; if (!glu.o || glu.ses !== sesion.inicio) { glu.o = nuevoGluc(Math.max(45, pesoUsuario() || pesoBiciKg || 80)); glu.ses = sesion.inicio; glu.avisos = {}; glu.tBarrita = 0; } return glu.o; }
function wGlucYo(w){ const o = glucYo(); return o ? wConGluc(o, w, FTP()) : w; }
setInterval(() => { const ahora = performance.now(), dt = glu.tU ? Math.min(2, (ahora - glu.tU) / 1000) : 0; glu.tU = ahora; glucTick(dt); }, 1000);
function glucTick(dt){ const o = glucYo(); if (!o || sesion.pausa || !dt) return;
  const w = Date.now() - vivo.tW < 3000 ? (vivo.w || 0) : 0, eraPaj = o.paj;
  if (o.toma) { const T = o.toma; T.alto = w > 1.05 * FTP() ? T.alto + dt : 0;
    if (T.alto >= 2) { const q = T.que, tom = cortarToma(o); aviso3d('✋ Has apretado: ' + (q === 'barrita' ? 'barrita' : q === 'gel' ? 'gel' : 'trago') + ' a medias · ' + tom + ' de ' + ALIM[q].g + ' g. El resto se pierde', 2800); log('Toma cortada: ' + q + ' ' + tom + ' g'); } }
  const f = pasoGluc(o, w, FTP(), dt); if (o.fin === 'ok') aviso3d('✔ Hecho · ' + Math.round(o.g / o.C * 100) + ' % de glucógeno, y lo que estás digiriendo', 1500);
  if (ruta.total > 50000) { const z = AVIT[o.avit]; if (z != null && ruta.dist > z * ruta.total) { avituallar(o); narrar('alta', '🥤 Avituallamiento: recoges un bidón, una barrita y un gel', 'avit'); } }
  const av = (k, prio, txt) => { if (!glu.avisos[k]) { glu.avisos[k] = true; narrar(prio, txt, 'gluc'); } };
  if (f < 0.5) av('50', 'baja', '🍝 Te queda la mitad del glucógeno: buen momento para comer algo en el llano');
  if (f < 0.3) av('30', 'media', '🍝 Glucógeno al ' + Math.round(f * 100) + ' %: come ya (barrita en el llano, gel si vas apretado)');
  if (f < NUTRI.aviso) av('25', 'alta', '⚠️ Piernas vacías: glucógeno al ' + Math.round(f * 100) + ' %. Te cuesta cada vez más pasar del FTP');
  if (o.paj && !eraPaj) { narrar('alta', '😵 ¡PÁJARA! Sin glucógeno: durante unos minutos no pasarás del 65 % de tu FTP. Un gel es lo más rápido', 'pajara'); aviso3d('😵 PÁJARA · come un gel', 3000); }
  if (!o.paj && eraPaj) { narrar('alta', '💪 Sales de la pájara. Sigue comiendo', 'pajara'); glu.avisos['25'] = false; }
  if (f > 0.55) { glu.avisos['50'] = false; glu.avisos['30'] = false; } }
function comerYo(que){ const o = glucYo(); if (!o) { aviso3d(sesion.corriendo ? 'Comer y beber: solo en rutas y carreras' : 'Comer y beber: cuando estés rodando'); return; }
  const w = vivo.w || 0, ftp = FTP(), g = pendAplicada(ruta.dist);
  if (!o.desp[que]) { aviso3d(ALIM[que].ico + ' No te quedan ' + (que === 'trago' ? 'tragos: los bidones están vacíos' : que === 'barrita' ? 'barritas' : 'geles')); return; }
  if (que === 'barrita' && (g > 5 || w > 0.9 * ftp)) { aviso3d('🍫 Ahora no puedes masticar: espera a un llano o bajada, por debajo del 90 % de tu FTP (' + Math.round(0.9 * ftp) + ' W)', 2600); return; }
  if (que === 'trago' && w > 1.3 * ftp) { aviso3d('🧴 A tope no se puede beber'); return; }
  if (o.toma) { aviso3d(ALIM[o.toma.que].ico + ' Espera: aún estás con ' + (o.toma.que === 'barrita' ? 'la barrita' : o.toma.que === 'gel' ? 'el gel' : 'el trago') + ' (' + Math.ceil(o.toma.dur - o.toma.t) + ' s)'); return; }
  comer(o, que); const d = o.desp; aviso3d(ALIM[que].ico + ' ' + ALIM[que].txt[0].toUpperCase() + ALIM[que].txt.slice(1) + ': ' + Math.round(o.toma.dur) + ' s sin apretar (más del 105 % del FTP lo corta) · quedan 🧴' + d.trago + ' 🍫' + d.barrita + ' ⚡' + d.gel, 2600);
  log('Comer: ' + que + ' · glucógeno ' + Math.round(o.g / o.C * 100) + ' %'); }
// botones de encendido del Play (toque corto): izq. = beber · dcho. = barrita · dos toques dcho. = gel
let encD = { t: 0, tm: null };
function nutriBoton(b){ if (b === 'encI') { comerYo('trago'); return true; }
  const ahora = Date.now(); if (encD.tm && ahora - encD.t < 450) { clearTimeout(encD.tm); encD.tm = null; comerYo('gel'); return true; }
  encD.t = ahora; aviso3d('🍫 Barrita… (toca otra vez rápido para gel)', 600); encD.tm = setTimeout(() => { encD.tm = null; comerYo('barrita'); }, 450); return true; }
document.addEventListener('keydown', e => { const m = { F2: 'trago', F3: 'barrita', F4: 'gel' }[e.key]; if (!m) return; e.preventDefault(); comerYo(m); });
function colorGluc(o){ const f = o.g / o.C; return o.paj ? '#a371f7' : f > 0.5 ? '#e3b341' : f > NUTRI.aviso ? '#f0883e' : '#f85149'; }
/* 12-dic (Carlos: «las barras de reserva se salen del recuadro»): las dos barras, del ancho de su celda (desde que está la casilla MARCHA la celda es más estrecha) */
function glucCelda(sola){ const o = glucYo(); if (!o) return ''; const f = o.g / o.C, c = colorGluc(o), est = o.estom.reduce((s, e) => s + e.g, 0);
  return (sola ? '<b>' + (o.paj ? 'pájara' : Math.round(f * 100) + ' %') + '</b>' : '<span style="display:block;font-size:12px;color:#9aa6b2;margin-top:4px;white-space:nowrap;line-height:14px">🍝 <b style="font-size:13px;color:' + c + '">' + (o.paj ? 'pájara' : Math.round(f * 100) + ' %') + '</b>' + (est > 0.5 ? ' <span style="color:#3fb950">+' + Math.round(est) + ' g</span>' : '') + '</span>')
    + '<span style="display:block;width:100%;max-width:120px;box-sizing:border-box;height:' + (sola ? 6 : 4) + 'px;border-radius:3px;background:#2a323c;margin-top:' + (sola ? 6 : 3) + 'px"><i style="display:block;height:100%;border-radius:3px;width:' + Math.round(f * 100) + '%;background:' + c + '"></i></span>'; }
function glucHtml(){ const o = glucYo(); if (!o) return ''; const f = o.g / o.C, c = colorGluc(o), est = o.estom.reduce((s, e) => s + e.g, 0), d = o.desp;
  return '<div class="mires">🍝 Glucógeno <b style="color:' + c + '">' + (o.paj ? '😵 pájara' : Math.round(f * 100) + ' %') + '</b><span class="bar"><i style="width:' + Math.round(f * 100) + '%;background:' + c + '"></i></span></div>'
    + '<div class="mires" style="font-size:.86em;opacity:.9">' + (o.toma ? ALIM[o.toma.que].ico + ' comiendo ' + Math.ceil(o.toma.dur - o.toma.t) + ' s · ' : '') + '🧴 ' + d.trago + ' · 🍫 ' + d.barrita + ' · ⚡ ' + d.gel + (est > 0.5 ? ' · <span style="color:#3fb950">digiriendo ' + Math.round(est) + ' g</span>' : '') + '</div>'; }

// --- los bots: comen solos en los ratos tranquilos; los que van mucho al límite a veces se despistan ---
function nutriBot(b, w, F, g, resta, dt){ if (!b.ficha || !comidaActiva()) return 1; if (!b.gl) { b.gl = nuevoGluc(b.kg); b.gl.g *= 0.8 + 0.2 * Math.random(); } const o = b.gl,   // v213: no todos desayunan igual: salen entre el 80 y el 100 %
   eraPaj = o.paj; pasoGluc(o, w, b.ftp * b.forma, dt); const f = o.g / o.C;
  if (ruta.total > 50000) { const z = AVIT[o.avit]; if (z != null && b.d > z * ruta.total) avituallar(o); }
  o.tDec = (o.tDec || 0) - dt; o.tUlt = (o.tUlt || 0) + dt;
  // disciplina de cada bot (0,3 … 1): los líderes comen con cabeza; los agresivos, peor. Los poco disciplinados esperan a ir más vacíos.
  if (o.disc == null) o.disc = Math.max(0.3, Math.min(1, 0.75 + (b.rol === 'lider' ? 0.2 : b.rol === 'gregario' ? 0.05 : 0) - 0.45 * ((b.agresividad || 0.5) - 0.5) + (Math.random() - 0.5) * 0.4));
  if (o.olvido > 0) o.olvido -= dt;
  if (o.tDec <= 0) { o.tDec = 20 + 20 * Math.random(); const tranquilo = g < 4 && w < 0.8 * F && !(b.ataque > 0) && !b.tren && resta > 1500, inten = Math.min(1, o.tAlto / 1200) + (o.cortadas || 0) * 0.1;
    // despiste: entre 15 y 40 min sin acordarse de comer; más probable cuanto más dura va la carrera y menos disciplinado es
    if (!(o.olvido > 0) && Math.random() < 0.012 * (1.4 - o.disc) * (1 + 2 * inten)) o.olvido = 900 + 1500 * Math.random();
    const umbral = 0.5 + 0.35 * o.disc;
    if (o.mandado > 0) { o.mandado -= o.tDec; if (!o.toma && f < 0.97) { if (g < 5 && w < 0.98 * F && !(b.ataque > 0) && resta > 800 ? comer(o, o.desp.barrita ? 'barrita' : o.desp.trago ? 'trago' : 'gel') : f < 0.4 && comer(o, 'gel')) { o.tUlt = 0; if (f > 0.75) o.mandado = 0; } } }
    if (!(o.olvido > 0) && f < NUTRI.aviso + 0.05 && o.desp.gel) comer(o, 'gel');
    else if (o.olvido > 0) {}
    else if (tranquilo && f < umbral && o.tUlt > 900 * (1.3 - o.disc)) { if (comer(o, o.desp.barrita ? 'barrita' : 'trago')) o.tUlt = 0; }
    else if (tranquilo && f < umbral + 0.08 && o.tUlt > 400) { if (comer(o, 'trago')) o.tUlt = 0; } }
  if (o.paj && !eraPaj && !sesion.demoTest) { const cerca = Math.abs(b.d - ruta.dist) < 400, imp = b.rol === 'lider' || b.equipo === 2;
    if (imp || cerca) narrar(imp ? 'alta' : 'media', '😵 ' + b.nombre + ' ha pasado la pájara: ' + (b.rol === 'lider' ? 'el líder se queda sin fuerzas' : 'se le ve sin fuerzas'), 'pajBot'); }
  return fuerzaGluc(o); }
// Clasificaciones: puertos (las subidas detectadas), metas volantes a 1/3 y 2/3, y meta (cuenta para la regularidad)
const carrera = { metas: [], yoPrev: 0, pasosYo: [], fuerte: 0, cd: 0, montYo: 0, reguYo: 0, tPanel: 0 };
// salida neutralizada (20-nov, Carlos): los primeros 400 m nadie se va; al pasarlos, salida real
const M_NEUTRA = 400;
function neutralizada(){ if (sesion.zwoRuta) return false; if (libreSinCarrera()) return false;   /* v388: en el recorrido libre no hay salida ni bandera */   // v189: en una sesión no hay salida neutralizada ni bandera
  const dentro = (ruta.dist - (carrera.dSalida || 0)) < M_NEUTRA || (sesion.tTotal || 0) < 5;
  if (!dentro && !carrera.salidaReal && sesion.corriendo) { carrera.salidaReal = true; aviso3d('🏁 ¡Salida real!'); narrar('alta', rivales.lista.some(r => r.grupeta) ? 'Fin de la neutralizada: la grupeta se pone a su ritmo' : '¡Bajan la bandera! Salida real: empieza la carrera', 'salidaReal'); }
  return dentro; }
function prepararCarrera(){ Object.assign(carrera, { grupeta: null, turnoYo: 0, cuentaRel: 0, ajuste: 1, lento: 0, tFuera: 0, wYo: null, tAvPulso: 0, dSalida: ruta.dist || 0, salidaReal: false, avNeutra: false, yoLat: 0, yoLatObj: 0, posYo: 'dentro', ladoYo: 0, manual: null, modoYo: null, tCarrilYo: 0, metas: [], yoPrev: ruta.dist || 0, pasosYo: [], fuerte: 0, cd: 0, montYo: 0, reguYo: 0 });
  const bots = rivales.lista.filter(r => r.tipo === 'bot'); if (!bots.length || bots[0].grupeta) return;
  const T = ruta.total;
  const segsC = (tramos.lista || []).filter(t => t.tipo === 'segmento');
  if (bots[0].ficha && segsC.length) {   // v151: puertos con su categoría y sprints con nombre de pueblo, sacados de los segmentos de la ruta
    const PTS_M = { HC: [10, 8, 6, 4, 2], '1': [8, 6, 4, 2], '2': [5, 3, 2, 1], '3': [3, 2, 1], '4': [2, 1] }, limpio = n => n.replace(/^\S+\s/, '').replace(/ \(\d+\)$/, '');
    const cats = segsC.filter(t => (t.segTipo === 'puerto' || t.segTipo === 'subida') && /cat\. (HC|\d)/.test(t.sub || '')).map(t => ({ t, cat: (t.sub.match(/cat\. (HC|\d)/) || [])[1] }))
      .sort((a, b) => (a.cat === 'HC' ? 0 : +a.cat) - (b.cat === 'HC' ? 0 : +b.cat));
    for (const { t, cat } of cats) { const d = Math.min(t.b, dMeta()); if (carrera.metas.some(m => m.tipo === 'puerto' && Math.abs(m.d - d) < 400)) continue;
      carrera.metas.push({ d, tipo: 'puerto', nombre: limpio(t.nombre) + ' (' + (cat === 'HC' ? 'HC' : cat + 'ª') + ')', pts: PTS_M[cat] || [2, 1], pasados: [] }); }
    const objetivos = T > 60000 ? [0.25, 0.5, 0.75] : T > 15000 ? [1 / 3, 2 / 3] : [];
    for (const fr of objetivos) { const x = T * fr; let mejor = null;
      for (const t of segsC) if (t.segTipo === 'sprint' && t.b < dMeta() - 3000 && Math.abs(t.b - x) < 5000 && !carrera.metas.some(m => m.tipo === 'sprint' && Math.abs(m.d - t.b) < 3000) && (!mejor || Math.abs(t.b - x) < Math.abs(mejor.b - x))) mejor = t;
      if (mejor) carrera.metas.push({ d: mejor.b, tipo: 'sprint', nombre: limpio(mejor.nombre), pts: [6, 4, 2, 1], pasados: [] });
      else { const d = Math.round(x / 100) * 100; if (!carrera.metas.some(m => Math.abs(m.d - d) < 600)) carrera.metas.push({ d, tipo: 'sprint', nombre: 'Meta volante km ' + (d / 1000).toFixed(1).replace('.', ','), pts: [6, 4, 2, 1], pasados: [] }); } }
  } else {
  for (const t of (tramos.lista || []).filter(t => t.tipo === 'subida')) carrera.metas.push({ d: Math.min(t.b, dMeta()), tipo: 'puerto', nombre: t.nombre.replace(/ \(km.*$/, ''), pts: /^Repecho/.test(t.nombre) ? [3, 2, 1] : [5, 3, 2, 1], pasados: [] });
  if (T > 8000) for (const fr of [1 / 3, 2 / 3]) { let d = Math.round(T * fr / 100) * 100; if (carrera.metas.some(m => Math.abs(m.d - d) < 600)) d += 700;
    carrera.metas.push({ d, tipo: 'sprint', nombre: 'Meta volante km ' + (d / 1000).toFixed(1).replace('.', ','), pts: [6, 4, 2, 1], pasados: [] }); }
  }
  carrera.tac = null; carrera.final = tipoFinal(); carrera.orden = 'libres'; carrera.rc = null;
  // v155 · fase 5 (Carlos): 1–2 incidentes en carreras largas, 1 en cortas; uno de cada ocho te toca a ti
  carrera.incid = []; sesion.incid = null; sesion.neutralRef = null; carrera.salida = null;
  if (bots[0].ficha && carreraConf().incidentes !== false) { const T0 = dMeta(), n = T0 > 40000 ? 1 + (Math.random() < 0.5 ? 1 : 0) : 1;
    for (let k = 0; k < n; k++) { const r = Math.random(), tipo = r < 0.55 ? 'pinchazo' : r < 0.8 ? 'cadena' : 'avería';
      carrera.incid.push({ d: T0 * 0.1 + Math.random() * (T0 * 0.9 - 300), tipo, quien: Math.random() < 0.125 && !sesion.espect ? 'yo' : bots[Math.floor(Math.random() * bots.length)], hecho: false }); } } setTimeout(pintarOrdenes, 0);
  carrera.metas.push({ d: dMeta(), tipo: 'meta', nombre: 'Meta', pts: [10, 7, 5, 3, 2, 1], pasados: [] });
  carrera.metas.sort((a, b) => a.d - b.d); pintarMetasMapa(); }
// v151 (Carlos): en el mapa, dónde se puntúa: ⚡ metas volantes y ⛰ premios de montaña con su categoría
function pintarMetasMapa(){ if (!mapa.m || typeof L === 'undefined' || !ruta.pts) return; if (mapa.metas) mapa.m.removeLayer(mapa.metas); mapa.metas = L.layerGroup().addTo(mapa.m);
  for (const m of carrera.metas || []) { if (m.tipo === 'meta') continue; const p = puntoEn(m.d), cat = m.tipo === 'puerto' ? ((m.nombre.match(/\((HC|\d)ª?\)$/) || [])[1] || '') : '';
    const ico = L.divIcon({ className: '', iconSize: [34, 22], iconAnchor: [17, 11], html: '<div style="background:' + (m.tipo === 'puerto' ? '#da3633' : '#2ea043') + ';color:#fff;border:2px solid #0d1117;border-radius:11px;font:700 12px system-ui;text-align:center;line-height:18px;white-space:nowrap;padding:0 4px">' + (m.tipo === 'puerto' ? '⛰' + (cat ? ' ' + cat : '') : '⚡') + '</div>' });
    L.marker([p.lat, p.lon], { icon: ico, interactive: true }).bindTooltip((m.tipo === 'puerto' ? '⛰ ' : '⚡ ') + m.nombre + ' · km ' + (m.d / 1000).toFixed(1).replace('.', ',') + ' · puntos ' + m.pts.join('-')).addTo(mapa.metas); } }
// v153 · fase 3 (finales): qué final tiene la carrera, mirando los segmentos y el perfil de los últimos km
function tipoFinal(){ const M = dMeta(), segs = (tramos.lista || []).filter(t => t.tipo === 'segmento');
  const sub = segs.filter(t => (t.segTipo === 'puerto' || t.segTipo === 'subida') && t.b >= M - 700 && t.b - t.a >= 1500).sort((a, b) => (b.b - b.a) - (a.b - a.a))[0];
  if (sub) return { tipo: 'subida', dPie: sub.a, nombre: sub.nombre.replace(/^\S+\s/, '') };
  const P = ruta.pts || [], ix = d => Math.max(0, Math.min(P.length - 1, Math.round(d / 10))), sube = (a, b) => ((P[ix(b)] || {}).ele - (P[ix(a)] || {}).ele) || 0;
  for (const L of [500, 800, 1200]) if (M - L > 0 && sube(M - L, M) / L >= 0.045) return { tipo: 'repecho', dPie: M - L };
  const rep = segs.filter(t => t.segTipo === 'repecho' && t.b >= M - 600)[0]; if (rep) return { tipo: 'repecho', dPie: rep.a };
  return { tipo: 'llano', dPie: M - 3000 }; }
function cruzarMetas(quien, d0, d1){
  for (const m of carrera.metas) if (d0 < m.d && d1 >= m.d && !m.pasados.includes(quien)) { m.pasados.push(quien); const k = m.pasados.length - 1, p = m.pts[k] || 0, yo = quien === 'yo';
    if (p) { if (m.tipo === 'puerto') { if (yo) carrera.montYo += p; else quien.mont += p; } else { if (yo) carrera.reguYo += p; else quien.regu += p; } }
    if (yo && m.tipo !== 'meta') narrar('alta', (m.tipo === 'puerto' ? '⛰ ' : '⚡ ') + m.nombre + ': pasas ' + (k + 1) + 'º' + (p ? ' · +' + p + (p === 1 ? ' punto' : ' puntos') : (k === 0 ? '' : '. Sin premio esta vez')), 'paso' + m.d);
    else if (!yo && k === 0 && m.tipo !== 'meta' && Math.abs(quien.d - ruta.dist) < 2000) narrar('alta', (m.tipo === 'puerto' ? '⛰ ' : '⚡ ') + quien.nombre + ' pasa primero por ' + m.nombre, 'pri' + m.d); } }
const apuntarPasos = (arr, d0, d1) => { for (let k = Math.floor(d0 / 100) + 1; k <= Math.floor(d1 / 100); k++) arr[k] = sesion.tTotal; };
// diferencia = cuánto hace que el primero pasó por el punto exacto donde estás ahora (como en la tele).
// 20-nov: antes se sumaba el tiempo desde el último poste de 100 m y salían «+0:11» a todos sin sentido.
function difTiempo(x, lider){ if (x === lider) return 0; if (x.llego && lider.llego) return x.tLlegada - lider.tLlegada;
  if (lider.d <= x.d) return 0;
  const k = Math.floor(x.d / 100), t0 = lider.pasos[k], t1 = lider.pasos[k + 1]; if (t0 == null) return null;
  const fr = (x.d - k * 100) / 100, tFin = t1 != null ? t1 : sesion.tTotal, dFin = t1 != null ? 100 : Math.max(1, lider.d - k * 100);
  const tLider = t0 + (tFin - t0) * Math.min(1, (x.d - k * 100) / dFin);
  return Math.max(0, sesion.tTotal - tLider); }
function pintarClasif(forzar){ const P = $('clasifPanel'); if (!P || P.hidden) return; if (!forzar && Date.now() - carrera.tPanel < 1000) return; carrera.tPanel = Date.now();
  const C = clasificacion(), lid = C[0], sig = carrera.metas.find(m => m.d > ruta.dist), f1 = x => x.toFixed(1).replace('.', ',');
  const grupeta = rivales.lista.some(r => r.tipo === 'bot' && r.grupeta);
  // como en carrera de verdad: los que van en el mismo grupo (menos de 2 s entre uno y el siguiente) tienen el mismo tiempo que su cabeza
  const vG = Math.max(2, velocidadRuta() || 6), cabDe = []; C.forEach((x, i) => { const prev = C[i - 1]; cabDe[i] = i && !x.llego && !prev.llego && (prev.d - x.d) / vG < 2 ? cabDe[i - 1] : x; });
  /* 11-dic (Carlos: «clasificación de tiempo, de montaña y de metas volantes, pasando de una a otra con las flechas hasta que se cierre la ventana»): tres vistas */
  const V = grupeta ? 0 : (carrera.vistaClas || 0), NOMV = ['⏱ Tiempo', '⛰ Montaña', '⚡ Metas volantes'];
  const pest = grupeta ? '' : '<div style="display:flex;gap:6px;margin:4px 0 6px">' + NOMV.map((n, k) => '<span onclick="vistaClas(' + k + ')" style="cursor:pointer;padding:3px 9px;border-radius:6px;font-weight:700;font-size:13px;' + (k === V ? 'background:#c6f432;color:#11160a' : 'background:#2b3540;color:#c5ccd3') + '">' + n + '</span>').join('') + '<span style="margin-left:auto;color:#8b96a1;font-size:12px;align-self:center">← →</span></div>';
  if (V) { const campo = V === 1 ? 'mont' : 'regu', L = C.map((x, i) => ({ x, i, p: x[campo] || 0 })).sort((a, b) => b.p - a.p || a.i - b.i);
    P.innerHTML = '<div class="cab">🏁 Clasificación <small>' + (sig ? 'próximo: ' + (sig.tipo === 'puerto' ? '⛰ ' : sig.tipo === 'sprint' ? '⚡ ' : '🏁 ') + sig.nombre + ' a ' + f1((sig.d - ruta.dist) / 1000) + ' km' : '') + '</small><button class="mini" onclick="alternarClasif()">✕</button></div>' + pest
      + '<table><tr><th></th><th>Corredor</th><th>' + (V === 1 ? '⛰ puntos' : '⚡ puntos') + '</th></tr>' + L.map(({ x, p }, n) => '<tr' + (x.yo ? ' class="yo"' : '') + '><td>' + (p ? n + 1 : '') + '</td><td>' + (x.yo ? 'Tú' : '<span style="color:' + x.color + '">●</span> ' + x.nombre + (x.sigla ? ' <small>(' + x.sigla + ')</small>' : '')) + '</td><td>' + (p || '—') + '</td></tr>').join('') + '</table>';
    return; }
  P.innerHTML = '<div class="cab">🏁 ' + (grupeta ? 'Grupeta' : 'Clasificación') + ' <small>' + (sig && !grupeta ? 'próximo: ' + (sig.tipo === 'puerto' ? '⛰ ' : sig.tipo === 'sprint' ? '⚡ ' : '🏁 ') + sig.nombre + ' a ' + f1((sig.d - ruta.dist) / 1000) + ' km' : '') + '</small><button class="mini" onclick="alternarClasif()">✕</button></div>' + pest
    + '<table><tr><th></th><th>Corredor</th><th>Dif.</th>' + (grupeta ? '' : '<th>⛰</th><th>⚡</th>') + '</tr>' + C.map((x, i) => { const dt = difTiempo(cabDe[i], lid);
      return '<tr' + (x.yo ? ' class="yo"' : '') + '><td>' + (i + 1) + '</td><td>' + (x.yo ? 'Tú' : '<span style="color:' + x.color + '">●</span> ' + x.nombre + (x.sigla ? ' <small>(' + x.sigla + ')</small>' : '')) + (x.llego ? ' 🏁' : '') + '</td><td>' + (i === 0 ? '—' : cabDe[i] === lid ? 'mismo t.' : dt != null ? '+' + hms(Math.max(0, dt)) : '+' + Math.round(lid.d - x.d) + ' m') + '</td>'
        + (grupeta ? '' : '<td>' + (x.mont || '') + '</td><td>' + (x.regu || '') + '</td>') + '</tr>'; }).join('') + '</table>'; }
function vistaClas(k, rel){ if (rivales.lista.some(r => r.tipo === 'bot' && r.grupeta)) return; carrera.vistaClas = rel ? ((carrera.vistaClas || 0) + k + 3) % 3 : k; pintarClasif(true); }
window.vistaClas = vistaClas;
/* ← → con la clasificación abierta cambian de vista (antes que la cámara y el cruce) */
addEventListener('keydown', ev => { const P = $('clasifPanel'); if (!P || P.hidden || !document.body.contains(P) || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return; if (rivales.lista.some(r => r.tipo === 'bot' && r.grupeta)) return;
  if (!ev.repeat) vistaClas(ev.key === 'ArrowRight' ? 1 : -1, true); ev.preventDefault(); ev.stopImmediatePropagation(); ev.stopPropagation(); }, true);
function alternarClasif(){ const P = $('clasifPanel'); if (P.parentNode !== document.body) document.body.appendChild(P); P.hidden = !P.hidden; colocarClasif(P); pintarClasif(true); pintarRivales(); }
/* 16-dic (Carlos: «hay ventanas como clasificación que pisan el banner superior izquierdo»): empieza debajo del bloque de Información (si está a la vista); CLASIF_BAJO=false lo deja en su sitio fijo de antes */
function colocarClasif(P){ try { if (P.hidden || window.CLASIF_BAJO === false) return; const I = $('hInfo'); const r = I && I.offsetParent ? I.getBoundingClientRect() : null; if (!r || !r.height) { P.style.top = ''; P.style.maxHeight = ''; return; } const t = Math.round(r.bottom + 10); if (t > innerHeight * 0.6) { P.style.top = ''; P.style.maxHeight = ''; return; } P.style.top = t + 'px'; P.style.maxHeight = 'calc(100vh - ' + (t + 44) + 'px)'; } catch (e) {} }
// En carrera la meta está 200 m antes del final del recorrido: se cruza y se sigue rodando
/* 22-dic (Carlos: «esta de 10,1 acaba en 9,9… deberíamos parar detrás de la línea de meta»): la llegada se daba 200 m antes del arco. Ahora es el propio arco META, que tramo-motor.js pone a META_FIN metros
   del final en las rutas de ida; lo que sobra es para frenar detrás. En circuitos (el arco está al empezar la vuelta), 8 m antes */
const lineal_ = () => !!(window.CIRC && CIRC.c && CIRC.c.lineal), metaFin = () => window.META_FIN != null ? +window.META_FIN : 60;
function dMeta(){ return rivales.lista.some(r => r.tipo === 'bot') && ruta.total > 2500 ? ruta.total - (lineal_() ? metaFin() : 8) : ruta.total; }
// Al terminar: los bots que aún no han llegado acaban su carrera (si te paras, te pasan) antes de sacar la clasificación
function finalizarBots(){ const bots = rivales.lista.filter(r => r.tipo === 'bot'); if (!bots.length || bots.every(b => b.llego)) return;
  const t0 = sesion.tTotal, av = window.avisar, na = window.narrar; window.avisar = () => {}; window.narrar = () => {};
  try { for (let k = 0; k < 7200 && bots.some(b => !b.llego); k++) { sesion.tTotal = t0 + k + 1;
      if (bots[0].grupeta) { for (const b of bots) if (!b.llego) { b.d += velocidadFisica(b.ftp * 0.75, pendAplicada(b.d), 0, b.q); if (b.d >= dMeta()) { b.llego = true; b.tLlegada = sesion.tTotal; } } continue; }
      const todos = bots.filter(b => !b.llego); for (const b of todos) { b.cerca = todos.filter(o => o !== b && Math.abs(o.d - b.d) < 15); b.cercaLejos = todos.filter(o => o !== b && o.d - b.d > -15 && o.d - b.d < 30); b.lejanos = []; moverBot(b, 1, b.cerca.map(o => o.d)); } } }
  finally { sesion.tTotal = t0; window.avisar = av; window.narrar = na; } }
// v151 · tiempo límite: el ganador + 6 % (llana), 10 % (media montaña) o 15 % (alta montaña), según el desnivel por km
function limiteFC(){ const P = ruta.pts || []; let up = 0; for (let i = 10; i < P.length; i += 10) up += Math.max(0, (P[i].ele || 0) - (P[i - 10].ele || 0)); const pk = up / Math.max(1, (ruta.total || 1) / 1000); return pk < 8 ? 0.06 : pk < 15 ? 0.10 : 0.15; }
function clasificacion(){ const yo = { yo: true, nombre: 'Tú', d: Math.min(ruta.dist, dMeta()), llego: ruta.dist >= dMeta(), tLlegada: (sesion.neutralRef && sesion.neutralRef.llego && sesion.tLlegada != null) ? Math.min(sesion.tLlegada, sesion.neutralRef.tLlegada) : sesion.tLlegada, pasos: carrera.pasosYo, mont: carrera.montYo, regu: carrera.reguYo };
  return [...(sesion.espect ? [] : [yo]), ...rivales.lista.filter(r => r.tipo === 'bot')].sort((a, b) => (a.llego && b.llego) ? a.tLlegada - b.tLlegada : a.llego ? -1 : b.llego ? 1 : b.d - a.d); }
const rivales = { lista: [] };
function prepararRivales(){
  if (mapa.rivales) mapa.rivales.forEach(m => mapa.m && mapa.m.removeLayer(m)); mapa.rivales = [];
  for (const r of rivales.lista) if (r.g && r.g.parent) r.g.parent.remove(r.g);
  rivales.lista = [];
  if (!ruta.activa || !ruta.total) { pintarRivales(); return; }
  const f = leerFantasma(claveRuta());
  if (!sesion.espect && !libreSinCarrera() && fantasmaActivo() && f && f.d && f.d.length > 2)
    rivales.lista.push({ tipo:'fantasma', nombre: f.completa ? 'Tu mejor vuelta' : 'Tu última salida', color:'#c9d1d9', datos:f, d:0, off:0,
      sub: (f.completa ? hms(f.t) : 'hasta km ' + (f.d[f.d.length - 1] / 1000).toFixed(1).replace('.', ',')) + ' · ' + f.fecha + (f.dif !== DIF() ? ' · dific. ' + f.dif + ' %' : '') });
  for (const l of liebres.filter(x => x.activa && !sesion.espect && !libreSinCarrera())) { const c = Object.assign({}, l); calibrarLiebre(c, ruta.dist || 0);
    rivales.lista.push({ tipo:'liebre', nombre:l.nombre, color:l.color, l:c, d: ruta.dist || 0, w:0,
      sub: String(l.media).replace('.', ',') + ' w/kg (' + String(l.min).replace('.', ',') + '–' + String(l.max).replace('.', ',') + ') · llegaría en ' + hms(c.tPrevisto) }); }
  rivales.lista.push(...crearBots());
  for (const r of rivales.lista) { r.d = ruta.dist || 0; r.off = ruta.dist || 0; r.delante = null; r.corto = r.tipo === 'bot' ? r.nombre : r.tipo === 'fantasma' ? '👻 ' + (r.datos.completa ? 'Mejor' : 'Última') : '🐇 ' + r.nombre.replace(/^liebre\s*/i, '');
    if (mapa.m && typeof L !== 'undefined') { const p = puntoEn(r.d); r.mk = L.circleMarker([p.lat, p.lon], { radius:7, color:'#0d1117', weight:2, fillColor:r.color, fillOpacity: r.tipo === 'fantasma' ? 0.6 : 1 }).bindTooltip(r.corto, { permanent: r.tipo !== 'bot', direction:'right', offset:[8, 0], className:'etRival' }).addTo(mapa.m); r.mk.getTooltip().getElement && setTimeout(() => { const e = r.mk.getTooltip() && r.mk.getTooltip().getElement(); if (e) e.style.setProperty('--c', r.color); }, 0); mapa.rivales.push(r.mk); } }
  prepararTramos(); prepararCarrera(); pintarRivales(); if (typeof dibujar === 'function') dibujar();
}
/* 12-dic (Carlos: «los rivales han aparecido después de la salida»): detrás de la línea no se dibujan (solo a más de 2 m del comienzo de la ruta), así que la parrilla va DELANTE, en filas de 3 desde 4 m; tú sales detrás, en la salida neutralizada */
function arrancarRivales(){ sesion.tLlegada = null; let nP = 0; for (const r of rivales.lista) { r.off = ruta.dist; if (r.tipo === 'liebre' || r.tipo === 'bot') { r.d = r.tipo === 'bot' && r.dParrilla != null ? r.dParrilla : r.tipo === 'bot' ? ruta.dist + 4 + Math.floor(nP++ / 3) * 2.2 + Math.random() * 0.6 : ruta.dist; r.dParrilla = null; r.llego = false; } if (r.tipo === 'bot') { r.wp = r.wpMax; r.esf = 0; r.stam = 1; r.fStam = 1; r.gl = null; r.tren = false; r.lanzado = false; r.atacoFinal = false; r.dAtk = null; r.noTira = 0; r.conmigo = false; r.tirad = false; r.espera = false; r.trenMio = false; r.reviento = false; r.ataque = 0; r.v = 0; r.pasos = []; r.mont = 0; r.regu = 0; r.persigue = 0; r.aparta = 0; r.vacia = false; } } prepararCarrera(); arrancarVigilancia(); }
function moverRivales(dt){
  pasoMiReserva(dt);
  if (!rivales.lista.length) { vivo.rebufo = 0; return; }
  if (!sesion.espect && ruta.dist >= dMeta() && !sesion.tLlegada) { sesion.tLlegada = sesion.tTotal; if (rivales.lista.some(r => r.tipo === 'bot')) { const C = clasificacion(), pos = C.findIndex(x => x.yo) + 1; narrar('alta', pos === 1 ? frase('tuGanas') : frase('tuMeta', { p: pos }), 'tuMeta'); } }
  const bots = rivales.lista.filter(r => r.tipo === 'bot'), vYo = velocidadRuta(), yo = { d: ruta.dist, v: vYo, lat: carrera.yoLat || 0, yo: true };
  if (bots.length) { const grupeta = bots[0].grupeta;
    // grupos (huecos de más de 20 m) → escapadas y quién va en cabeza
    const orden = [...(sesion.espect ? [] : [{ d: ruta.dist, yo: true }]), ...bots.filter(b => !b.llego)].sort((a, b) => b.d - a.d), grupos = [];
    for (const x of orden) { const g = grupos[grupos.length - 1]; if (g && g[g.length - 1].d - x.d <= 20) g.push(x); else grupos.push([x]); }
    grupos.forEach((g, i) => { const tras = grupos[i + 1], esc = !grupeta && tras && g.length <= 6 && tras.length >= g.length + 2 && g[g.length - 1].d - tras[0].d >= 40;
    if (!grupeta) { try { pasoRelevosCarrera(bots, dt, grupos); } catch (e) { window.GRUPO_ERROR = 'relevos: ' + String(e).slice(0, 200); } }   /* 12-dic: relevos en carrera */
      g.forEach((x, j) => { const f = g.length > 1 ? j / (g.length - 1) : 0; if (x.yo) { carrera.fGrupoYo = f; carrera.nGrupoYo = g.length; } else { x.escapado = esc; x.enCabeza = j === 0 || (j === 1 && g[0].yo); x.fGrupo = f; x.nGrupo = g.length; } }); });
    // tu ataque: más del 120 % de tu FTP 5 s seguidos con bots cerca → algunos salen a tu rueda
    if (!grupeta && !sesion.espect) { carrera.fuerte = vivo.w > 1.2 * FTP() ? carrera.fuerte + dt : 0; carrera.cd -= dt;
      if (carrera.fuerte >= 5 && carrera.cd <= 0 && bots.some(b => Math.abs(b.d - ruta.dist) < 30)) { carrera.cd = 60; const g = pendAplicada(ruta.dist), sal = [];
        for (const b of bots) { const gap = ruta.dist - b.d; if (gap < -5 || gap > 40 || b.wp < 0.4 * b.wpMax || b.llego) continue;
          let pr = g > 2 ? (b.perfil === 'escalador' ? 0.6 : 0.25) : (b.perfil === 'rodador' ? 0.45 : b.perfil === 'sprinter' ? 0.35 : 0.2);
          if (b.ficha) { if (b.equipo === 2) continue; const fr = ruta.dist / Math.max(1, dMeta()); pr *= fr > 0.6 ? 1.8 : fr > 0.3 ? 1.2 : 0.7; if (b.rol === 'lider' && fr > 0.5) pr += 0.3; if (b.rol === 'gregario') pr += 0.1; pr = Math.min(0.9, pr); }
          if (Math.random() < pr) { b.persigue = 45; sal.push(b.nombre); } }
        narrar('alta', sal.length ? frase('tuAtaque', { l: sal.join(', '), v: sal.length > 1 ? 'salen' : 'sale' }) : frase('tuAtaqueSolo'), 'tuAtaque'); } }
    for (const b of bots) b.d0 = b.d; }
  if (bots.length && bots[0].grupeta) {   // grupeta: un solo grupo a ritmo fijo, de dos en dos; si te quedas atrás, afloja y te espera
    const G = carrera.grupeta || (carrera.grupeta = { d: bots[0].d }), F = bots[0].ftp, g = pendAplicada(G.d);
    // velocidad a la que un ciclista A RUEDA hace los W/kg de la zona (con tu peso y tu aire); el que tira hace más
    const z = zonaActual(), kgYo = pesoCiclista(), rebG = Math.min(0.45, 0.355 + 0.0016 * bots.length) * rebufoPend(g);   // más grupo, más abrigo (9 → 0,37; 30 → 0,40; 60 → 0,45) carrera.ajuste = carrera.ajuste ?? 1;
    // manda el pulso: por encima del techo, el grupo afloja poco a poco; cuando bajas, recupera
    const fc = Date.now() - (vivo.tP || 0) < 5000 ? vivo.p : null, tec = TECHO(), acomp = !!bots[0].acomp;
    if (!acomp && fc && tec && fc > tec) { carrera.ajuste = Math.max(0.7, carrera.ajuste - 0.004 * dt); if (!carrera.tAvPulso || sesion.tTotal - carrera.tAvPulso > 60) { carrera.tAvPulso = sesion.tTotal; aviso3d('❤ ' + fc + ' ppm, por encima de ' + tec + ': el grupo afloja'); narrar('media', 'Pulso por encima del techo: la grupeta afloja un poco', 'pulsoAlto'); } }
    else if (fc && tec && fc < tec - 4) carrera.ajuste = Math.min(1, carrera.ajuste + 0.002 * dt);
    // si te pones a tirar por encima de tu zona, aviso y el grupo afloja para que te metas a rueda
    carrera.wYo = (carrera.wYo ?? vivo.w) + ((vivo.w || 0) - (carrera.wYo ?? vivo.w)) * Math.min(1, dt / 15);
    if (!acomp && sesion.tTotal > 60 && carrera.wYo > z.max * FTP() * 1.03) { carrera.tFuera = (carrera.tFuera || 0) + dt;
      if (carrera.tFuera > 15 && !(carrera.lento > 0)) { carrera.lento = 25; aviso3d('Vas a ' + Math.round(carrera.wYo) + ' W, por encima de ' + z.n + ': el grupo afloja para que te metas a rueda'); narrar('media', 'Estás tirando por encima de tu zona: el grupo afloja, métete a rueda', 'tirando'); } }
    else carrera.tFuera = 0;
    if (carrera.lento > 0) carrera.lento -= dt;
    /* v233 (Carlos: «los bots van a saltitos atrás y adelante»): medido, a 10–12 m de ti el grupo cambiaba de golpe entre su ritmo y esperarte (930 tirones en 20 min, hasta 5,5 m/s). Ahora la espera entra poco a poco y el grupo acelera y frena suave */
    const vAntes = G.v, hueco = G.d - ruta.dist, kEsp = Math.max(0, Math.min(1, (hueco - 6) / 8));
    let P = wkgGrupeta() * kgYo * carrera.ajuste * (carrera.lento > 0 ? 0.9 : 1) * (1 - 0.3 * kEsp);
    vientoCtx = vientoCara(G.d); G.v = velocidadFisica(P, g, rebG); vientoCtx = 0; if (kEsp > 0) G.v = G.v * (1 - kEsp) + Math.min(G.v, Math.max(1, velocidadRuta() * 0.92)) * kEsp;   // te has quedado: te esperan de verdad
    if (neutralizada()) { const vy = velocidadRuta(); G.v = Math.min(G.v, G.d - ruta.dist > 6 ? Math.max(1.2, vy - 0.3) : Math.max(1.5, vy + 0.3)); }   // salida neutralizada
    if (acomp) { const vy = Math.max(0, velocidadRuta() || 0); G.v = Math.max(0, vy + Math.max(-3, Math.min(3, (ruta.dist + 1.5 - G.d) * 0.5))); }   /* v388: acompañantes del libre: el grupo va a tu velocidad, contigo en medio */
    // TU RELEVO (si lo activas con K): te avisa, el grupo va a tu rueda mientras tiras; J para pasar
    if (carrera.turnoYo > 0) { carrera.turnoYo -= dt; G.v = Math.min(G.v, Math.max(1, velocidadRuta() - 0.05)); if (G.d > ruta.dist - 1.5) G.d = ruta.dist - 1.5;
      if (carrera.turnoYo <= 0) acabarTurno('Relevo hecho: apártate y métete al final del grupo'); }
    G.pausaRelevos = carrera.turnoYo > 0;
    if (vAntes != null && isFinite(vAntes) && !neutralizada()) { const fr = acomp ? 3 : 0.6, ac = acomp ? 2.5 : 0.4; G.v = vAntes + Math.max(-fr * dt, Math.min(ac * dt, G.v - vAntes)); }   /* v233: sin tirones */
    G.d = Math.min(ruta.total + 30, G.d + G.v * dt);
    formarGrupeta(G, bots, dt);
    if (G.relevo && carrera.relevosYo) { carrera.cuentaRel = (carrera.cuentaRel || 0) + 1; const enGrupo = G.d - ruta.dist < 20 && G.d - ruta.dist > -3;
      if (carrera.cuentaRel >= Math.min(8, bots.length) && enGrupo && g < 5 && !(carrera.turnoYo > 0)) { carrera.cuentaRel = 0; carrera.turnoYo = 35 + Math.round(15 * Math.random());
        aviso3d('🔄 Te toca relevo: ' + Math.round(carrera.turnoYo) + ' s · J para pasar'); narrar('alta', 'Te toca relevo: tira ' + Math.round(carrera.turnoYo) + ' segundos, o pulsa J para pasar', 'turnoYo'); } }
    bots.forEach((b, i) => { b.d = Math.min(ruta.total, G.d - b.off); b.v = G.v; b.w = potenciaPara(G.v, g, b.off < 0.5 ? 0 : 0.38 * rebufoPend(g), b.q, vientoCara(b.d));
      if (b.d >= dMeta() && !b.llego) { b.llego = true; b.tLlegada = sesion.tTotal; if (b.neutralRef) { const tr = b.neutralRef === 'yo' ? sesion.tLlegada : (b.neutralRef.llego ? b.neutralRef.tLlegada : null); if (tr != null) b.tLlegada = Math.min(b.tLlegada, tr); } } }); }
  else if (bots.length) { const todos = [yo, ...rivales.lista.filter(r => r.tipo !== 'fantasma')];
    // v150 · bloque 1: cada grupo va al ritmo que aguanta la mayoría (percentil 30 de lo que irían solos a su ritmo de crucero); el fuerte no tira del grupo hasta romperlo
    { const fr = gg => gg > 2 ? 0.92 : gg < -2 ? 0.45 : 0.82, ord = bots.filter(b => !b.llego).sort((a, b) => b.d - a.d), G = [];
      for (const x of ord) { const gr = G[G.length - 1]; if (gr && gr[gr.length - 1].d - x.d <= 20) gr.push(x); else G.push([x]); }
      G.forEach((gr, k) => { const mb = gr.filter(x => !(x.ataque > 0)); if (mb.length < 2) { gr.forEach(x => x.vGrupo = null); return; }
        const gg = pendAplicada(mb[0].d), vs = mb.map(x => velocidadFisica(fr(gg) * x.ftp * x.forma * (x.fStam || 1), gg, 0, x.q, vientoCara(mb[0].d))).sort((a, b) => a - b);   /* v162: con el viento que hay ahí */
        // v216 (arreglo 13: «bots flojos en la Fuenfría»): subiendo, el grupo de cabeza aprieta según avanza la carrera (percentil 15 → 35 → 50 del ritmo de cada uno)
        const prog = mb[0].d / Math.max(1, dMeta()), pc = gg > 2 && k === 0 && bots[0] && bots[0].ficha ? (prog > 0.6 ? 0.3 : prog > 0.25 ? 0.25 : 0.15) : 0.15;
        let vG = vs[Math.min(vs.length - 1, Math.floor(vs.length * pc))];
        // con otro grupo delante a menos de 200 m (y no es una fuga consentida de 1–4): aprietan para enlazar, como la cola del pelotón
        const del = G[k - 1]; if (del && del[del.length - 1].d - gr[0].d < 200 && del.length >= 3) vG *= gg > 2 ? 1.02 : 1.06;   /* v162: subiendo, sin rebufo, enlazar cuesta de verdad */
        gr.forEach(x => x.vGrupo = vG); });
      // v151 · grupeta de cortados: los grupos que van a más de 40 s del pelotón ruedan juntos y tranquilos; el que va solo espera al grupo que le viene detrás
      if (bots[0] && bots[0].ficha && G.length > 1) { const ip = G.reduce((a, g, k) => g.length > G[a].length ? k : a, 0), pel = G[ip];
        G.forEach((gr, k) => { if (k <= ip) return; const gapS = (pel[pel.length - 1].d - gr[0].d) / Math.max(3, gr[0].v || 3); if (gapS < 40) return;
          const det = G[k + 1]; if (gr.length === 1 && det && gr[0].d - det[0].d < 300 && !(gr[0].vacia)) { const x = gr[0]; x.vGrupo = velocidadFisica(0.65 * x.ftp * x.forma * (x.fStam || 1), pendAplicada(x.d), 0, x.q, vientoCara(x.d)); x.cortado = true; return; }
          if (gr.length >= 2) { const vs = gr.map(x => velocidadFisica(0.8 * x.ftp * x.forma * (x.fStam || 1), pendAplicada(x.d), 0, x.q, vientoCara(x.d))).sort((a, b) => a - b); const vG = vs[Math.floor(vs.length * 0.5)] * 0.98; gr.forEach(x => { x.vGrupo = Math.min(x.vGrupo || vG, vG); x.cortado = true; }); } });
        // v216 (arreglo 13: «el pelotón se rompe demasiado al coronar»): sueltos o en 2–3, con un grupo de 4 o más detrás a menos de 15 s → se dejan coger (ahorran)
        G.forEach((gr, k) => { if (k <= ip || gr.length > 3) return; const det = G.slice(k + 1).find(g => g.length >= 4); if (!det) return; const vd = Math.max(3, det[0].v || 3), gs = (gr[gr.length - 1].d - det[0].d) / vd; if (gs > 15) return;
          gr.forEach(x => { if (x.ataque > 0 || x.escapado) return; x.vGrupo = Math.min(x.vGrupo || 99, vd * 0.9); }); });
      }
      if (bots[0] && bots[0].ficha) tacticaCarrera(bots, dt); }
    for (const b of bots) { b.lejanos = todos.filter(o => o !== b && o.d - b.d >= 30 && o.d - b.d < 300); b.cercaLejos = todos.filter(o => o !== b && o.d - b.d > -15 && o.d - b.d < 30); b.cerca = b.cercaLejos.filter(o => Math.abs(o.d - b.d) < 15); moverBot(b, dt, b.cerca);
      const fP = formaPeloton(b.d, b.v || 8), abOn = viento.kmh && b.nGrupo > 3 && abanicoEn(b.d).c > 0.5, fuera = b.lane != null && Math.abs(b.lane) > Math.max(...fP.carriles) + 0.05 && !abOn;   // v211: la vía se estrecha o el grupo se estira → a su sitio ya
      b.tCarril = (b.tCarril || 0) - dt; if (abOn && b.tCarril > 1) b.tCarril = 1; if (fuera && b.tCarril > 0.6) b.tCarril = 0.3 * Math.random(); if (b.tCarril <= 0) { b.tCarril = 2 + 3 * Math.random();
        const Ab = viento.kmh && b.nGrupo > 3 ? abanicoEn(b.d) : null, jA = Ab ? Math.round((b.fGrupo || 0) * (b.nGrupo - 1)) : 0;   // v214: abanico
        const nuevo = Ab && Ab.c > 0.5 ? (jA < Ab.K ? Ab.s * (-Ab.Lmax + 2 * Ab.Lmax * jA / Math.max(1, Ab.K - 1)) : Ab.s * Ab.Lmax) : elegirCarril(Object.assign(b, { laneObj: b.lane }), b.cerca, 3), cambiando = bots.filter(x => x.lane != null && x.lat != null && Math.abs(x.lat - x.lane) > 0.15).length;
        if (nuevo !== b.lane && (fuera || (Ab && Ab.c > 0.5) || cambiando < (fP.n >= 2 ? 4 : 2))) b.lane = nuevo; } } }
    // v211: aviso del latigazo si vas a cola de un grupo grande con una curva cerrada a 300 m
    if (!sesion.espect && bots[0] && !bots[0].grupeta && (carrera.nGrupoYo || 0) >= 6 && (carrera.fGrupoYo || 0) > 0.6) { const C = curvaDelante(ruta.dist, 300); if (C && C.giro >= 80 && C.d - ruta.dist > 150 && carrera.curvaAvisada !== C.d) { carrera.curvaAvisada = C.d; narrar('media', '↪️ Curva cerrada a ' + Math.round((C.d - ruta.dist) / 50) * 50 + ' m y vas a cola: habrá latigazo. Sube puestos o prepárate para apretar a la salida.', 'latigo'); } }
  // tu carril: lo elige la app (adelantar por donde hay sitio, meterte en un hueco, caer por él si te quedas)
  if (bots.length) { carrera.tCarrilYo = (carrera.tCarrilYo || 0) - dt;
    /* 10-dic (Carlos: «era fuera del grupo: si estoy escapado o rodando solo, con los botones colocarme en la carretera»): sin nadie a menos de 25 m ya no se
       deshace: te pones en ese sitio al momento y te quedas hasta que vuelvas a tocar. Dentro del grupo, como el viejo (esperas hueco; 90 s y vuelves a colocarte solo) */
    if (carrera.manual && sesion.tTotal > carrera.manual.hasta) { carrera.manual = null; aviso3d('↔ Vuelves a colocarte solo'); }
    if (carrera.manual) { const M = carrera.manual, solo = !bots.some(b => !b.llego && Math.abs(b.d - ruta.dist) < 25);   /* v235: entras en tu fila cuando a tu altura hay hueco */
      if (solo) { M.puesto = true; M.hasta = Infinity; M.solo = true; carrera.yoLatObj = M.lat; }
      else if (M.solo) { carrera.manual = null; carrera.tSitio = 0; }   /* te alcanzan o los alcanzas: vuelves a tu posición elegida (a cubierto o por fuera) */
      else if (!M.puesto) { const ocupa = bots.some(b => !b.llego && b.lat != null && Math.abs(b.lat - M.lat) < 0.6 && Math.abs(b.d - ruta.dist) < 2.3);
        if (!ocupa) { M.puesto = true; M.hasta = sesion.tTotal + 90; carrera.yoLatObj = M.lat; aviso3d('✓ Dentro: ya vas en esa fila', 1500); }
        else if (sesion.tTotal - (M.tAviso || 0) > 5) { M.tAviso = sesion.tTotal; aviso3d('↔ Esperando hueco en esa fila · si lo ves delante, aprieta y entras al llegar', 2200); } }
      else { const ocupa = bots.some(b => !b.llego && b.lat != null && Math.abs(b.lat - (carrera.yoLat || 0)) < 0.5 && Math.abs(b.d - ruta.dist) < 1.9);
        M.choque = ocupa ? (M.choque || 0) + dt : 0;
        if (M.choque > 0.4) { M.puesto = false; M.choque = 0; carrera.tCarrilYo = 0; aviso3d('↔ Te han cerrado el hueco: esperas otro en esa fila', 2000); } else carrera.yoLatObj = M.lat; } }
    if (!(carrera.manual && carrera.manual.puesto) && carrera.tCarrilYo <= 0) {   /* mientras esperas el hueco, te sigues colocando solo (esquivando) */ carrera.tCarrilYo = 0.5; const A = viento.kmh && (carrera.nGrupoYo || 0) > 3 ? abanicoEn(ruta.dist) : null, j = A ? Math.round((carrera.fGrupoYo || 0) * (carrera.nGrupoYo - 1)) : 0;
      carrera.yoLatObj = A && A.c > 0.5 && carrera.posYo !== 'fuera' ? (j < A.K ? A.s * (-A.Lmax + 2 * A.Lmax * j / Math.max(1, A.K - 1)) : A.s * A.Lmax) : miCarril(bots, vYo, 0.5); }
    carrera.yoLat = (carrera.yoLat || 0) + ((carrera.yoLatObj || 0) - (carrera.yoLat || 0)) * Math.min(1, dt / 1.2); }
  { const rObj = sesion.corriendo ? rebufoEn(ruta.dist, rivales.lista.filter(r => r.tipo !== 'fantasma' && !r.llego).map(r => r.tipo === 'bot' ? r : r.d), bots.length ? carrera.yoLat || 0 : 0, bots.length && (carrera.nGrupoYo || 0) > 1 ? Math.round((carrera.fGrupoYo || 0) * (carrera.nGrupoYo - 1)) : null) : 0; vivo.rebufoObj = rObj; vivo.rebufo = sesion.corriendo ? (vivo.rebufo || 0) + (rObj - (vivo.rebufo || 0)) * Math.min(1, (dt || 0.25) * 0.8) : 0;
    if (sesion.corriendo && !sesion.pausa) { sesion.tRodado = (sesion.tRodado || 0) + (dt || 0.25); if (vivo.rebufo > 0.05) sesion.tRueda = (sesion.tRueda || 0) + (dt || 0.25); } }   /* v368: cuánto vas a rueda */   /* v301 (Carlos: «con el grupo empezaron otra vez» los tirones): dentro de un grupo el rebufo saltaba de 0 a 0,45 de un cuarto de segundo a otro y tu velocidad hasta 3 m/s; ahora entra y sale en un par de segundos */
  // v214: aviso del abanico (una vez por tramo de viento)
  if (bots.length && sesion.corriendo && !sesion.espect && viento.kmh && !neutralizada()) { const A = abanicoEn(ruta.dist), pos = Math.round((carrera.fGrupoYo || 0) * Math.max(0, (carrera.nGrupoYo || 1) - 1)) + 1;
    if (A.c > 0.55 && (carrera.nGrupoYo || 0) > A.K) { if (!carrera.abAvisado) { carrera.abAvisado = true; narrar('alta', pos > A.K ? '🌬️ Abanico: vas en la cuneta (' + pos + 'º, caben ' + A.K + ' en diagonal). Casi sin rebufo: sube o te cortan' : '🌬️ Abanico: vas protegido en el primer abanico (' + pos + 'º de ' + A.K + '). No te dejes caer', 'abanico'); } }
    else if (A.c < 0.3) carrera.abAvisado = false; }
  if (bots.length && sesion.corriendo) { if (!sesion.espect) { apuntarPasos(carrera.pasosYo, carrera.yoPrev, ruta.dist); cruzarMetas('yo', carrera.yoPrev, ruta.dist); } carrera.yoPrev = ruta.dist;
    for (const b of bots) { apuntarPasos(b.pasos, b.d0, b.d); cruzarMetas(b, b.d0, b.d); if (b.lat != null && b.lane != null && !b.grupeta) { if (b.vLat == null) { b.vLat = 0.18 + 0.2 * Math.random(); b.fase = Math.random() * 6.28; b.fw = 0.12 + 0.3 * Math.random(); b.amp = 0.03 + 0.07 * Math.random(); }
      b.lat = moverLateral(b.lat, b.lane + b.amp * Math.sin((sesion.tTotal || 0) * b.fw + b.fase), b.vLat, dt); } } pintarClasif(); vigilarCarrera(dt); }
  for (const r of rivales.lista) {
    if (r.tipo === 'bot') { if (r.mk) { const p = puntoEn(r.d); r.mk.setLatLng([p.lat, p.lon]); } continue; }
    if (r.tipo === 'fantasma') { const a = r.datos.d, x = sesion.tTotal / r.datos.paso, i = Math.floor(x);
      r.d = Math.min(ruta.total, r.off + (i >= a.length - 1 ? a[a.length - 1] : a[i] + (a[i + 1] - a[i]) * (x - i))); }
    else if (r.d < ruta.total) { const g = pendAplicada(r.d); r.w = potLiebre(r.l, g); r.v = velocidadFisica(r.w, g, 0, undefined, vientoCara(r.d)); r.d = Math.min(ruta.total, r.d + r.v * dt);
      if (r.d >= ruta.total && !r.llego) { r.llego = true; avisar(r.nombre + ' ha llegado en ' + hms(sesion.tTotal) + '.'); } }
    const delante = r.d > ruta.dist; if (r.delante !== null && delante !== r.delante && sesion.tTotal > 5) avisar(delante ? r.nombre + ' te ha pasado.' : 'Has pasado a ' + r.nombre + '.');
    r.delante = delante;
    if (r.mk) { const p = puntoEn(r.d); r.mk.setLatLng([p.lat, p.lon]); } }
  pintarRivales(); }
function pintarRivales(){
  const v = Math.max(2, velocidadRuta() || 6);
  const enCarrera = rivales.lista.some(r => r.tipo === 'bot'), corriendo = sesion.corriendo || sesion.tTotal;
  let cab = '', lista = rivales.lista;
  if (enCarrera && !sesion.corriendo && sesion.tTotal) { const a = $('rivales3d'), b = $('rivalesFila'); for (const x of [a, b]) if (x) { x.innerHTML = ''; x.style.display = 'none'; } return; }   // carrera terminada: fuera de la pantalla (la clasificación sigue en 🏁)
  const SE = sesion.espect ? espSeguido() : null;
  if (enCarrera && corriendo) { const C = clasificacion(), pos = SE ? C.indexOf(SE) + 1 : C.findIndex(x => x.yo) + 1, bots = rivales.lista.filter(r => r.tipo === 'bot' && r !== SE);
    const grupo = bots.filter(b => Math.abs(b.d - ruta.dist) < 15).length;
    const grz = bots[0] && bots[0].grupeta, z = zonaActual();
    cab = (grz ? '<div class="r" style="--c:#3fb950;pointer-events:auto">🚴 Grupeta <b>' + (carreraConf().wkgG ? 'a mano' : z.n) + '</b> · ' + wkgGrupeta().toFixed(1).replace('.', ',') + ' W/kg · ' + wGrupeta() + ' W' + (carreraConf().objW ? ' · objetivo ' + carreraConf().objW : '') + ((carrera.ajuste ?? 1) < 0.98 ? ' · ❤ aflojando ' + Math.round((1 - carrera.ajuste) * 100) + ' %' : '') + ' <button class="sec mini" onclick="cambiarZona(-1)" title="Bajar zona (Av Pág)">−</button><button class="sec mini" onclick="cambiarZona(1)" title="Subir zona (Re Pág)">+</button> <button class="sec mini" onclick="alternarRelevosYo()" title="Relevos contigo (Mayús + J)">' + (carrera.relevosYo ? '🔄 relevos: sí' : '🔄 relevos: no') + '</button></div>'
        + (carrera.turnoYo > 0 ? '<div class="r" style="--c:#f0883e;pointer-events:auto">🔥 <b>Tiras tú: ' + Math.ceil(carrera.turnoYo) + ' s</b> <button class="sec mini" onclick="pasarRelevo()" title="Pasar (J)">pasar (J)</button></div>' : '') : '')
      + '<div class="r" style="--c:#ffd33d;cursor:pointer;pointer-events:auto" onclick="alternarClasif()" title="Ver la clasificación">' + (SE ? '👀 ' + SE.nombre + ' · ' : '') + '🏁 <b>' + pos + 'º</b> de ' + C.length + (grupo ? ' · en grupo con ' + grupo : ' · solo') + (vivo.rebufo > 0.02 && !SE ? ' · 🌀 a rueda −' + Math.round(vivo.rebufo * 100) + ' % de aire' : '') + '</div>';
    const cerca = bots.slice().sort((a, b) => Math.abs(a.d - ruta.dist) - Math.abs(b.d - ruta.dist)).slice(0, innerHeight <= 900 || innerWidth <= 1500 ? 2 : 4), lider = C[0].yo ? null : C[0];
    lista = [...rivales.lista.filter(r => r.tipo !== 'bot'), ...(lider && !cerca.includes(lider) ? [lider] : []), ...cerca].sort((a, b) => b.d - a.d); }
  else if (vivo.rebufo > 0.02 && corriendo) cab = '<div class="r" style="--c:#ffd33d">🌀 a rueda −' + Math.round(vivo.rebufo * 100) + ' % de aire</div>';
  if (enCarrera && !corriendo) lista = rivales.lista.filter(r => r.tipo !== 'bot');
  if (enCarrera && corriendo && sesion.corriendo) cab = radarHtml() + cab;
  if (corriendo && sesion.corriendo && !SE) cab = miReservaHtml() + glucHtml() + cab;
  const html = cab + (enCarrera && !corriendo ? '<div class="r" style="--c:#ffd33d">🏁 Carrera con ' + rivales.lista.filter(r => r.tipo === 'bot').length + ' bots · <small>salís todos juntos</small></div>' : '') + lista.map(r => { const dif = r.d - ruta.dist, m = Math.round(Math.abs(dif));
    const txt = !sesion.corriendo && !sesion.tTotal ? '<small>' + r.sub + '</small>' : (m < 3 ? (SE ? '<b>con ' + SE.nombre + '</b>' : '<b>a tu lado</b>') : '<b>' + (m >= 1000 ? (m / 1000).toFixed(2).replace('.', ',') + ' km' : m + ' m') + '</b> ' + (dif > 0 ? 'delante' : 'detrás') + ' <small>≈ ' + hms(m / v) + (r.tipo === 'liebre' && r.w ? ' · ' + Math.round(r.w) + ' W' : '') + '</small>');
    return '<div class="r" style="--c:' + r.color + '">' + (r.tipo === 'bot' ? (corriendo && !r.llego ? estadoRes(r) + ' ' : '') + (r.ico || '') + ' ' + (r.llego ? '🏁 ' : '') : '') + r.nombre + ' · ' + txt + '</div>'; }).join('');
  const a = $('rivales3d'), b = $('rivalesFila');
  const abierta = $('clasifPanel') && !$('clasifPanel').hidden;
  if (a) { a.innerHTML = html; a.style.display = html && !abierta && typeof v3 !== 'undefined' && v3.activo ? 'flex' : 'none'; }
  if (b) { b.innerHTML = html; b.style.display = html && !(typeof v3 !== 'undefined' && v3.activo) ? 'flex' : 'none'; } }
// rivales en el 3D: ciclistas con el color del rival (el fantasma, translúcido) y su nombre encima
// muñeco de lejos (20-nov, «las carreras de 20 ya parecían atascarse»): el mismo ciclista, con ~1/9 de los triángulos y fundido
// en una pieza por material (de ~105 piezas a ~10). Se usa a partir de ~40 m, donde no se nota la diferencia.
function conPocoDetalle(f){ const O = {}, red = (n, d, m) => Math.max(m, Math.round((n || d) / 3));
  for (const k of ['SphereGeometry', 'CylinderGeometry', 'LatheGeometry', 'TorusGeometry', 'TubeGeometry']) O[k] = THREE[k];
  try {
    THREE.SphereGeometry = class extends O.SphereGeometry { constructor(r, w, h, ...a){ super(r, red(w, 32, 6), red(h, 16, 4), ...a); } };
    THREE.CylinderGeometry = class extends O.CylinderGeometry { constructor(a, b, h, rs, ...x){ super(a, b, h, red(rs, 32, 6), ...x); } };
    THREE.LatheGeometry = class extends O.LatheGeometry { constructor(p, seg, ...a){ super(p, red(seg, 12, 6), ...a); } };
    THREE.TorusGeometry = class extends O.TorusGeometry { constructor(r, t, rs, ts, ...a){ super(r, t, Math.max(3, Math.round((rs || 12) / 2)), red(ts, 48, 8), ...a); } };
    THREE.TubeGeometry = class extends O.TubeGeometry { constructor(p, ts, r, rs, c){ super(p, red(ts, 64, 6), r, Math.max(4, Math.round((rs || 8) / 2)), c); } };
    return f(); }
  finally { Object.assign(THREE, O); } }
function fusionarPorMaterial(g){ g.updateMatrixWorld(true); const grupos = new Map();
  const oculto = o => { for (let q = o; q && q !== g; q = q.parent) if (!q.visible) return true; return false; };   /* 10-dic (Carlos: «quita a los bots la botella de agua de las manos»): el bidón estaba oculto como grupo, pero sus piezas no, y se fundían igual */
  g.traverse(o => { if (!o.isMesh || oculto(o) || Array.isArray(o.material) || o.material.transparent) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    if (!geo.attributes.normal) geo.computeVertexNormals(); if (!grupos.has(o.material)) grupos.set(o.material, []); grupos.get(o.material).push(geo); });
  const out = new THREE.Group();
  for (const [mat, L] of grupos) { const n = L.reduce((s, x) => s + x.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let i = 0;
    const conUV = (mat.alphaMap || mat.map || mat.bumpMap) && L.every(x => x.attributes.uv), UV = conUV ? new Float32Array(n * 2) : null;
    const conCol = !!mat.vertexColors, CO = conCol ? new Float32Array(n * 3).fill(1) : null;   /* 10-dic (Carlos: «salen con la cara negra»): la cara del muñeco completo lleva colores por vértice; al fundir se perdían */   // 21-nov: el casco necesita sus uv (agujeros)
    for (const x of L) { P.set(x.attributes.position.array, i * 3); N.set(x.attributes.normal.array, i * 3); if (UV) UV.set(x.attributes.uv.array, i * 2); if (CO && x.attributes.color && x.attributes.color.itemSize === 3) CO.set(x.attributes.color.array, i * 3); i += x.attributes.position.count; x.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (UV) geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); if (CO) geo.setAttribute('color', new THREE.BufferAttribute(CO, 3));
    const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; out.add(m); }
  return out; }
// rival ligero: lo que no se mueve (cuadro, cuerpo, brazos, cabeza) fundido en una pieza por material; piernas, bielas y ruedas sueltas para que pedalee
// v150 (Carlos: «personas hundidas en el terreno»): pies a la altura del punto MÁS ALTO bajo su silueta, no solo del punto central
const sueloAlto = (h, x, z, r = 0.4) => h ? Math.max(h(x, z), h(x + r, z), h(x - r, z), h(x, z + r), h(x, z - r)) : 0;
/* 29-dic P175: rivales con nuestro cuerpo (ciclista-real.js) sobre su bici de siempre */ const rivalNuevo = () => { try { return !!(window.CICLISTA_REAL && CICLISTA_REAL.rivalListo && CICLISTA_REAL.rivalListo()); } catch (e) { return false; } };
/* 2-ene-2027 P226 (medido: 750 de las 1.400 piezas de la carrera eran las bicis de los rivales, 14 ms por imagen en la tablet): las piezas quietas de cada bici, en una sola con el color en cada punto, y un material para todas. RIVAL_SUELTO = true: como antes */
const MAT_BICI = {}, MAT_RIVAL = m => { const k = 'b' + m.material.color.getHexString(); return MAT_BICI[k] || (MAT_BICI[k] = m.material); };
function unaPieza(p) { const L = p.children.filter(o => o.isMesh && !o.children.length && !Array.isArray(o.material) && !o.material.map && !o.material.alphaMap && !o.material.transparent && o.material.color && !o.geometry.index); if (L.length < 2) return; let n = 0; for (const o of L) n += o.geometry.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let b = 0;
  for (const o of L) { o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix), q = g.attributes.position.count, c = o.material.color, vc = o.material.vertexColors && g.attributes.color; P.set(g.attributes.position.array, b * 3); N.set(g.attributes.normal.array, b * 3); for (let i = 0; i < q; i++) { C[(b + i) * 3] = c.r * (vc ? vc.getX(i) : 1); C[(b + i) * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); C[(b + i) * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); } b += q; p.remove(o); o.geometry.dispose(); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, MAT_BICI.todo || (MAT_BICI.todo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .1, side: THREE.DoubleSide }))); m.castShadow = true; m.name = 'bici rival'; p.add(m); }
function ciclistaLigero(K){ const g = conPocoDetalle(() => hacerCiclista(K, { sencillo: true })), u = g.userData, nuevo = rivalNuevo(); if (nuevo) CICLISTA_REAL.soloBici(g);   /* 10-dic (Carlos: «deja las cosas como estaban en el modelo viejo»): el bot del viejo tal cual */ if (u.brazoComer && u.brazoComer.bidon) u.brazoComer.bidon.visible = false;   /* 10-dic (Carlos: «¿qué es eso blanco que llevan en la mano?»): el bidón de beber, escondido antes de fundir (fundido ya no se podía esconder) */
  const mueve = new Set();   /* 10-dic (Carlos: «¿qué bots has puesto? cuadrados… coge el muñeco del viejo que estaba bien»): el muñeco completo, sin «sencillo» ni rebaja a un tercio; las piezas quietas se siguen fundiendo y de lejos va la silueta */
  const marcar = o => { if (o) o.traverse(x => mueve.add(x)); };
  for (const p of u.piernas) [p.biela, p.muslo, p.musloPiel, p.rodilla, p.tibia, p.calcetin, p.pie].forEach(marcar);   /* v336 (Carlos: «el gemelo izquierdo de los bots no se mueve»): la tibia se fundía con lo quieto */ for (const w of u.ruedas) marcar(w);
  const quieto = new THREE.Group(); g.updateMatrixWorld(true);
  for (const o of g.children.slice()) { if (mueve.has(o)) continue; let tiene = false; o.traverse(x => { if (mueve.has(x)) tiene = true; }); if (tiene) continue; quieto.add(o.clone()); g.remove(o); }
  const fus = fusionarPorMaterial(quieto); fus.children.forEach(m => { m.castShadow = true; }); g.add(fus);
  for (const w of u.ruedas) { const T = new THREE.Group(); for (const c of w.children.slice()) { T.add(c.clone()); w.remove(c); } const fw = fusionarPorMaterial(T); for (const m of fw.children.slice()) w.add(m); }   // cada rueda gira entera: sus piezas, fundidas g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (nuevo && !window.RIVAL_SUELTO) { unaPieza(fus); for (const w of u.ruedas) unaPieza(w); for (const p of u.piernas) if (p.biela && p.biela.isMesh && !p.biela.material.map) p.biela.material = MAT_RIVAL(p.biela); }
  if (nuevo) CICLISTA_REAL.vestirRival(g, K);
  return g; }
// carteles: se dibujan una vez por nombre, color y estado, y se reutilizan
const cacheCarteles = new Map();
function cartelNombre(txt, color, estado){ const clave = txt + '|' + color + '|' + (estado || ''), hecho = cacheCarteles.get(clave); if (hecho) return hecho.clone();
  const sp = cartelNombreNuevo(txt, color, estado); cacheCarteles.set(clave, sp); return sp.clone(); }
function cartelNombreNuevo(txt, color, estado){ const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');   /* v319 (Carlos: «no se ven bien»): el doble de resolución, letra más grande y con borde */
  x.fillStyle = 'rgba(13,17,23,.82)'; x.beginPath(); x.roundRect(8, 16, 496, 96, 28); x.fill(); x.fillStyle = color; x.fillRect(8, 16, 24, 96);
  if (estado) { x.fillStyle = estado; x.beginPath(); x.arc(464, 64, 20, 0, Math.PI * 2); x.fill(); }
  x.font = 'bold 54px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(txt, 262, 66, 410); x.fillStyle = '#fff'; x.fillText(txt, 262, 66, 410);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(2.4, 0.6, 1); s.position.y = 2.45; s.material.sizeAttenuation = true; s.renderOrder = 10; return s; }
// v145 · dos niveles de detalle para los bots (Carlos: «elige los cambios para un perfecto equilibrio visual/rendimiento»).
// Con el muñeco nuevo cada bot son ~14.000 triángulos en 46 piezas; con 60 bots, ~2.800 piezas por fotograma (lo que más cuesta).
// Cerca (40 m en calidad media, 60 en alta, 25 en baja) va el bot completo y pedaleando; más lejos, una silueta de UNA sola pieza (~3.000 triángulos)
// con los mismos colores, que a esa distancia no se distingue. Así el pelotón entero pasa a unas 500 piezas.
function siluetaRival(K){
  const g = conPocoDetalle(() => conPocoDetalle(() => hacerCiclista(K, { sencillo: true }))), nuevo = rivalNuevo(); if (nuevo) CICLISTA_REAL.soloBici(g, true); g.updateMatrixWorld(true);
  const P = [], N = [], C = [];
  g.traverse(o => { if (!o.isMesh || !o.visible) return; const m = [].concat(o.material)[0]; if (!m || m.transparent) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const esc = new THREE.Vector3().setFromMatrixScale(o.matrixWorld); if (o.geometry.boundingSphere.radius * Math.max(esc.x, esc.y, esc.z) < 0.045) return;   // a 40 m no se ve: dedos, labios, rueda del casco, cremallera…
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); geo.applyMatrix4(o.matrixWorld); if (!geo.attributes.normal) geo.computeVertexNormals();
    const c = m.color || new THREE.Color(0x888888), n = geo.attributes.position.count; P.push(...geo.attributes.position.array); N.push(...geo.attributes.normal.array); for (let i = 0; i < n; i++) C.push(c.r, c.g, c.b); geo.dispose(); });
  // simplificación por celdillas de 3 cm: se juntan los vértices de cada celdilla y se tiran los triángulos que quedan aplastados
  const Q = 0.03, P2 = [], N2 = [], C2 = [], qz = v => Math.round(v / Q) * Q, vis = new Set(), kz = (x, y, z) => (Math.round(x / Q) + 512) * 1048576 + (Math.round(y / Q) + 512) * 1024 + Math.round(z / Q) + 512;
  for (let t = 0; t < P.length; t += 9) { const a = [qz(P[t]), qz(P[t + 1]), qz(P[t + 2])], b = [qz(P[t + 3]), qz(P[t + 4]), qz(P[t + 5])], c = [qz(P[t + 6]), qz(P[t + 7]), qz(P[t + 8])];
    const ka = kz(...a), kb = kz(...b), kc = kz(...c); if (ka === kb || kb === kc || ka === kc) continue; const lo = Math.min(ka, kb, kc), hi = Math.max(ka, kb, kc), kt = lo + '|' + (ka + kb + kc - lo - hi) + '|' + hi; if (vis.has(kt)) continue; vis.add(kt);
    P2.push(...a, ...b, ...c); for (let k = 0; k < 9; k++) { N2.push(N[t + k]); C2.push(C[t + k]); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C2, 3)); geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); me.castShadow = true; me.name = 'silueta'; if (nuevo) me.add(CICLISTA_REAL.cuerpoLejos(K)); return me; }
const UMBRAL_DETALLE = () => ({ alta: 60, media: 40, baja: 25 })[$('calidad3d') ? $('calidad3d').value : 'media'] || 40;
/* v249 (Carlos: «van a saltos, no es fluido el movimiento de los corredores»): la carrera se calcula 4 veces por segundo; el dibujo perseguía
   cada salto y aceleraba y frenaba 4 veces por segundo. Ahora entre cálculo y cálculo sigue a su velocidad (estimada) y corrige poco a poco */
function dPrevista(o, d, clave){ const ahora = performance.now() / 1000, S = o[clave] || (o[clave] = { d, t: ahora, v: 0 });
  if (d !== S.d) { const dtU = ahora - S.t, salto = d - S.d; if (Math.abs(salto) > 40 || dtU > 2) S.v = 0; else if (dtU > 0.04) { const vi = salto / dtU; S.v = S.v ? S.v * 0.55 + vi * 0.45 : vi; } S.d = d; S.t = ahora; }
  return d + S.v * Math.min(0.4, ahora - S.t); }
function avanzarDibujo(r, dt){ if (r._dvImg === v3.nImg) return; r._dvImg = v3.nImg;   /* v330: avance del dibujo de un corredor, una sola vez por imagen (la cámara de «Ver carrera» lo pide antes de colocarse) */
  { const S = r._sv2 || (r._sv2 = { t: performance.now() / 1000, d: r.d, v: 0 }), ahora = performance.now() / 1000;
      if (r.d !== S.d) { const du = ahora - S.t, sal = r.d - S.d; if (du > 0.05 && Math.abs(sal) < 60) { const vi = Math.max(0, sal / du); S.v = S.v ? S.v * 0.7 + vi * 0.3 : vi; } S.d = r.d; S.t = ahora; }
      const obj = r.d + S.v * Math.min(1.5, ahora - S.t);
      if (r.dVis == null || obj - r.dVis > 60 || obj - r.dVis < -15) { r.dVis = obj; r._vv = S.v; }   /* v286: si el dibujo va más de 15 m por delante (al volver de ×10 a ×1), se recoloca en vez de quedarse parado esperando */
      else { const err = obj - r.dVis, quiere = Math.max(0, S.v + err * 0.8); r._vv = (r._vv == null ? S.v : r._vv) + (quiere - (r._vv == null ? S.v : r._vv)) * Math.min(1, dt * 3); r.dVis += Math.max(0, r._vv) * dt; } } }
let SIL_IMG = -1; function hacerRival3D(r, k) { if (r.esperaMu && r.g && rivalNuevo()) { r.esperaMu = false; try { v3.escena.remove(r.g); } catch (e) {} r.g = null; }   /* ya han bajado: se cambia por el nuevo */
    if (!r.g || r.esc !== v3.escena) { const col = new THREE.Color(r.color).getHex();
      const K = Object.assign({}, COLORES_CICLISTA, { maillot: col, franja: (r.sigla && FRANJA_EQUIPO[r.sigla] != null) ? FRANJA_EQUIPO[r.sigla] : 0xffffff, franjaAncha: r.tipo === 'bot', casco: cascoRival(col, r.dorsal || k), cuadro: r.tipo === 'fantasma' ? 0xf2f2f2 : 0x222222, detalle: col, sexo: r.ficha && r.ficha.sexo, semilla: ((r.dorsal || k) * 7 + ((r.dorsal || k) >> 2)) % 97 }); if (r.tipo === 'bot' && !r.avatar) r.esperaMu = !rivalNuevo() && !!window.CICLISTA_REAL && CICLISTA_REAL.modo === 'nuevo';
      const AV = r.avatar && USUARIOS[r.avatar], KA = AV && Object.assign({}, COLORES_CICLISTA, AV.colores || {}, { bici: biciDe(r.avatar) }), opA = AV && Object.assign({}, AV.op || {}, { dorsal: String(r.dorsal) });
      r.g = AV ? hacerCiclista(KA, opA) : r.tipo === 'bot' ? ciclistaLigero(K) : hacerCiclista(K, { sencillo: true });
      if (AV) conCanyon(hacerCiclista(KA, opA), KA).then(g2 => { if (!g2 || !r.g || r.esc !== v3.escena) return; const viejo = r.g; if (r.cartel) { viejo.remove(r.cartel); g2.add(r.cartel); } v3.escena.remove(viejo); g2.scale.setScalar(escRival(true)); v3.escena.add(g2); r.g = g2; }).catch(() => {});
      if (r.tipo === 'fantasma') r.g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.42; o.material.depthWrite = false; o.castShadow = false; } });
      if (r.tipo === 'bot' && !AV) { r.detalle = r.g.children.slice(); r.sil = null; r.lejosNivel = false; r.hazSil = () => { r.hazSil = null; r.sil = siluetaRival(K); r.sil.visible = false; r.g.add(r.sil); }; if (window.RIVALES_DE_GOLPE) r.hazSil(); }
      r.cartel = cartelNombre((r.dorsal ? r.dorsal + ' ' : '') + r.nombre + (r.sigla ? ' · ' + r.sigla : ''), r.color); r.g.add(r.cartel); if (r.tipo !== 'fantasma') r.g.scale.setScalar(escRival(!!AV)); v3.escena.add(r.g); r.esc = v3.escena; r.dVis = r.d; } }
setInterval(() => { try { if (!window.CARGA_MUNDO || window.RIVALES_DE_GOLPE || !window.v3 || !v3.escena || !rivales || !rivales.lista || !rivales.lista.length) return; if (!!window.CICLISTA_REAL && CICLISTA_REAL.modo === 'nuevo' && !rivalNuevo()) return; const r = rivales.lista.find(q => q.tipo === 'bot' && (!q.g || q.esc !== v3.escena)); if (r) { hacerRival3D(r, rivales.lista.indexOf(r)); if (r.g) r.g.visible = false; window._rivPre = (window._rivPre || 0) + 1; } } catch (e) { window.GRUPO_ERROR_PRE = String(e && e.stack || e).slice(0, 300); } }, 40);
function moverRivales3D(dt, dYo){
  if (!v3.escena) return;   /* v235: mientras se rehace el 3D (recorrido libre, cambio de escenario) no hay escena donde ponerlos */
  // carteles (20-nov: «aquí molestan los nombres»): sin cartel a menos de 40 m; de cada grupo, solo el que va en cabeza
  const conCartel = new Set(); { let ultimo = null; for (const b of rivales.lista.filter(r => r.tipo === 'bot' && r.dVis != null).sort((a, b) => b.dVis - a.dVis)) {
    if (Math.abs(b.dVis - dYo) < 40) { ultimo = b; continue; } if (!ultimo || ultimo.dVis - b.dVis > 15) conCartel.add(b); ultimo = b; } }
  // v216 (Carlos: «hay ciclistas mezclados… no deberían solaparse tanto»): solo en el dibujo, el de detrás de la misma fila se dibuja como poco 1,6 m más atrás (la carrera no cambia)
  { const B = rivales.lista.filter(r => r.tipo === 'bot' && r.dVis != null && !r.llego).sort((a, b) => b.dVis - a.dVis), hechos = [];
    // v225 (Carlos: «hoy he visto desaparecer los que estaban en primera vista… luego aparecía otro bot»): los retrasos se sumaban por toda la fila (medido: el pelotón dibujado 25–45 m por detrás y saltos de hasta 27 m de un fotograma a otro).
    // Ahora: primero medio metro de lado; si aun así no cabe, como mucho 1,6 m detrás del de delante DE VERDAD (sin cadena); y todo suavizado
    const sigo_ = window.SEGUIR_D != null, dYD = dYo - (sigo_ ? 0 : Math.max(0, Math.min(20, +window.YO_ATRAS_SIM || 0))), an0 = anchoEn(dYo), yoL = !sigo_ && window.YO_LAT_SIM != null ? +window.YO_LAT_SIM : carrera.yoLat || 0, contraYo = (la, d) => !sigo_ && Math.abs(yoL - la) < 0.65 && Math.abs(dYD - d) < 1.9,   /* 13-dic tarde (2º vídeo: seguía pasando): el hueco se guarda donde se DIBUJA tu bici (va 2-3,5 m por detrás de tu sitio) y en tu lado dibujado; antes, en tu sitio de cálculo, y un bot 3 m «detrás» caía dentro de tu cabeza */   /* 13-dic (vídeo de Carlos en la vista de los ojos: un bot ocupaba su sitio y la cámara quedaba dentro de su cabeza): tú también cuentas como obstáculo */
      choca = (la, d) => contraYo(la, d) || hechos.some((o, i) => i >= hechos.length - 10 && Math.abs(o.latObj - la) < 0.55 && o.dVis - d < 1.6);
    for (const r of B) { const la = r.lat || 0; let lo = la, d = r.dVis;
      /* v301 (Carlos: «con 6 en un grupo trasero no había tirones, con el grupo empezaron otra vez»): en un grupo grande el corredor volvía a su sitio en cuanto quedaba libre un fotograma y al siguiente chocaba otra vez: ida y vuelta varias veces por segundo.
         Ahora se queda en el hueco que encontró y solo vuelve a su sitio tras 2 s libre */
      r._tLa = choca(la, d) ? 0 : (r._tLa || 0) + dt; const pref = r.latObj != null && Math.abs(r.latObj - la) < 1.15 && r._tLa < 2 ? r.latObj : la;
      if (!choca(pref, d)) lo = pref;
      else { const cand = [la, r.latObj, la + 0.55, la - 0.55, la + 1.1, la - 1.1].filter(x => x != null && Math.abs(x - la) < 1.15 && Math.abs(x) < an0 - 0.5); const libre = cand.find(x => !choca(x, d));   /* primero, el hueco que ya tenía */ if (libre != null) lo = libre; else { const del = hechos.slice(-10).filter(o => Math.abs(o.latObj - la) < 0.55); if (del.length) d = Math.min(d, Math.min(...del.map(o => o.dVis)) - 1.6); if (contraYo(lo, d)) d = d < dYD ? dYD - 1.9 : dYD + 1.9; } }
      r.latObj = lo; const k2 = Math.min(1, dt * 1.4); r.latDib = r.latDib == null ? lo : r.latDib + (lo - r.latDib) * k2; const off = d - r.dVis; r.offDib = r.offDib == null ? off : r.offDib + (off - r.offDib) * k2; r.dDib = r.dVis + r.offDib; hechos.push(r); } }
  /* 31-dic P221 (medido: los 59 rivales se hacían todos en la primera imagen de la carrera y la paraban varios segundos): ahora se van haciendo mientras se ve la pantalla de carga y, si falta alguno, de los más cercanos a los más lejanos y sin pasarse del cupo de cada imagen. window.RIVALES_DE_GOLPE = true: como antes */
  { const t0 = performance.now(), P = rivales.lista.filter(r => !r.g || r.esc !== v3.escena || (r.esperaMu && rivalNuevo())); if (P.length) { const d = r => Math.abs((r.dVis != null ? r.dVis : r.d) - dYo); P.sort(P.length > 15 ? (a, b) => (b.d || 0) - (a.d || 0) : (a, b) => d(a) - d(b)); for (const r of P) { hacerRival3D(r, rivales.lista.indexOf(r)); if (!window.RIVALES_DE_GOLPE && performance.now() - t0 > 14) break; } } }
  rivales.lista.forEach((r, k) => { if (!r.g || r.esc !== v3.escena) return;
    /* v281 (Carlos: con 36, 48 y 60 corredores «tiemblan adelante y atrás», también sin paisaje): con muchos corredores el cálculo de la carrera llega a saltos;
       antes cada corredor se pegaba a esa posición (y retrocedía si se había adelantado). Ahora lleva su propia velocidad, que se corrige poco a poco, y nunca va hacia atrás */
    { const ahora = performance.now() / 1000; avanzarDibujo(r, dt);
      /* v302 (Carlos: «en ver carrera no tiembla ni con 60 bots… que haga lo de la carrera pedaleando a mano»): en «Ver carrera» la cámara va pegada a un corredor y todos salen del mismo cálculo.
         Pedaleando, cada corredor cercano se dibuja a SU DISTANCIA DE TI (que cambia despacio) contada desde tu posición dibujada: el mismo reparto, sin vaivén entre tu cámara y ellos */
      if (!sesion.espect && sesion.corriendo && r.tipo === 'bot' && v3.dVis != null && Math.abs(r.d - ruta.dist) < 250) { const SY = v3._svYo, tY = SY ? Math.min(0.5, ahora - SY.t) : 0;
        const relObj = r.d - ruta.dist; void tY;
        r._rel = r._rel == null || Math.abs(relObj - r._rel) > 30 ? relObj : r._rel + (relObj - r._rel) * Math.min(1, dt * 2); r.dVis = v3.dVis + r._rel; }
      else r._rel = null; }
    if (r.tipo === 'bot' && r.offDib != null) r.dDib = r.dVis + r.offDib;   /* v302: se dibujaba con la posición del fotograma anterior (calculada antes de moverlo) y tu cámara con la de este: un fotograma de desfase que temblaba con cada cambio de ritmo de la pantalla */
    const lejos = Math.abs(r.dVis - dYo); r.g.visible = lejos < 700 && r.dVis > 2; if (!r.g.visible) return;
    if (!r.sil && r.hazSil && lejos > UMBRAL_DETALLE() - 12 && v3.nImg !== SIL_IMG) { SIL_IMG = v3.nImg; r.hazSil(); }   /* P221: la silueta se hace la primera vez que hace falta, una por imagen */
    if (r.sil) { const ln = lejos > UMBRAL_DETALLE(); if (ln !== r.lejosNivel) { r.lejosNivel = ln; r.sil.visible = ln; for (const c of r.detalle) c.visible = !ln; } }
    const cerca = lejos < 150 && !r.lejosNivel;   // a más de 150 m (o con la silueta) no se ve pedalear: no se mueven piernas ni ruedas
    if (r.cartel) { let ver;   /* v319 (Carlos: «salen nombres encima de los corredores, pero no duran mucho y no se ven bien»): un cartel que sale dura al menos 5 s; se enciende a más de 40 m y se apaga a menos de 25; crece con la distancia */
      if (r.tipo !== 'bot') ver = lejos > 10;
      else { const ahora = performance.now(); if (conCartel.has(r) && lejos < 300) r._cartHasta = ahora + 5000; ver = (r._cartHasta || 0) > ahora && lejos > 25 && lejos < 320; }
      r.cartel.visible = ver; if (ver) { const k = Math.max(1, Math.min(3.5, lejos / 45)); r.cartel.scale.set(2.4 * k, 0.6 * k, 1); r.cartel.position.y = 2.45 + (k - 1) * 0.35; } }   // en el pelotón, sin carteles encima de la cámara
    const anV = anchoEn(r.dVis ?? r.d), lat = r.tipo === 'bot' ? Math.max(-anV + 0.35, Math.min(anV - 0.35, (v3.latBase ?? 0) + (r.latDib ?? r.lat ?? ((k % 3) - 1) * CARRIL) * (v3.kFilas ?? 1))) : r.avatar ? (v3.latYo ?? 0.5) - 1.0 - 0.8 * k : Math.max(0.6, anV - 0.55);   /* v234: liebre y fantasma, pegados al arcén; Susana y tú (con muñeco propio), por el centro */
    colocarEnVia(r.g, Math.max(3, Math.min(ruta.total - 3, r.tipo === 'bot' && r.dDib != null ? r.dDib : r.dVis)), r.parado > 0 && !r.caido ? Math.max(lat, Math.min(2.2, anV - 0.5)) : lat, 1, 0.18);
    if (r.coche && r.coche.g) colocarEnVia(r.coche.g, Math.max(3, r.dVis - 7), 3.4, 1, 0);
    if (r.caido) { if (r.parado > 0) { const k_ = poseCaida((r.parado0 || 99) - r.parado, r.parado), l_ = (r.dorsal || 0) % 2 ? 1 : -1; r.g.rotateY(0.5 * k_ * l_); r.g.rotateZ(1.42 * k_ * l_); r.g.position.y += 0.16 * k_; } else r.caido = false; }
    if (r.aparece != null) { const ver_ = performance.now() >= r.aparece; r.g.visible = ver_; if (ver_) r.aparece = null; }
    try { const cm = v3.cam || window.CAM_SIM; if (cm && r.g.visible) { const w_ = r._wv || (r._wv = new THREE.Vector3()), c_ = r._cv || (r._cv = new THREE.Vector3()); r.g.getWorldPosition(w_); cm.getWorldPosition(c_); r._camD = Math.hypot(w_.x - c_.x, w_.z - c_.z); if (r._camD < 1.2 && Math.abs(w_.y + 1.4 - c_.y) < 1.5) r.g.visible = false; } } catch (e) { r._camErr = String(e).slice(0, 120); }   /* 13-dic (vídeo de Carlos, vista de los ojos): un bot pegado a la cámara (en horizontal) no se dibuja; nunca se ve su cabeza por dentro */
    if (r.tipo === 'bot' && !r.grupeta && sesion.corriendo) { const est = colorRes(r);
      if (r.cartel && r.cartelEst !== est) { r.g.remove(r.cartel); r.cartel = cartelNombre((r.dorsal ? r.dorsal + ' ' : '') + r.nombre + (r.sigla ? ' · ' + r.sigla : ''), r.color, est); r.g.add(r.cartel); r.cartelEst = est; }
      if (!r.llego && (r.vacia || (r.gl && r.gl.paj)) && !sesion.pausa) {   /* v308 (Carlos: «veo muñecos cabeceando por cansancio cuando la carrera lleva 1,9 km… un profesional no puede cansarse tanto tan pronto»): antes bastaba con bajar del 25 % de la reserva de esfuerzo, que pasa en cualquier ataque; ahora solo reventados o en pájara */ r.balanceo = (r.balanceo || 0) + dt * 7; r.g.rotateZ(Math.sin(r.balanceo) * 0.09); } }
    const u = r.g.userData, vel = (r.tipo === 'liebre' || r.tipo === 'bot') && sesion.corriendo && !sesion.pausa ? (r.v || velocidadFisica(r.w || 100, pendAplicada(r.d))) : (sesion.corriendo && !sesion.pausa ? 7 : 0);
    if (vel > 0 && cerca) { if (u.real) u.real.lejos = lejos; u.giro += 85 / 60 * Math.PI * 2 * dt; posarPiernas(r.g); { const T = (r.b && r.b.gl && r.b.gl.toma) || (r.gl && r.gl.toma) || null; posarBrazo(r.g, T ? gestoComer(T) : 0, T && T.que); } for (const w of u.ruedas) w.rotation.x += vel * dt / 0.335; if (u.canyon) girarCanyon(u, vel * dt); } });   /* v351 (Carlos: «que giren los pedales con los pies y las ruedas»): en los rivales, plato, bielas y ruedas de la Canyon también giran · v247: los rivales también se llevan la mano a la boca */
}
// al terminar: si has completado la ruta y es tu mejor tiempo, pasa a ser tu fantasma (si no hay ninguna completa, se guarda la última)
function etiquetaBici(r){ if (!r || !r.tipo) return ''; const T = TIPOS_BICI[r.tipo] || {}; return (T.ic || '') + ' ' + (T.nombre || r.tipo).toLowerCase() + (r.rueda != null ? (r.rueda >= 50 ? ' · 🌀 en grupo (' + r.rueda + ' % a rueda)' : r.rueda >= 10 ? ' · 🌀 ' + r.rueda + ' % a rueda' : ' · en solitario') : ''); }
function guardarFantasma(){
  if (!ruta.activa) return;
  const reg = sesion.registro.filter(r => !r.pausa && r.dist != null); if (reg.length < 60) return;
  const d0 = reg[0].dist, PASO = 2, d = []; for (let i = 0; i < reg.length; i += PASO) d.push(Math.round(reg[i].dist - d0));
  const completa = ruta.dist >= ruta.total - 2, t = reg.length, ant = leerFantasma(claveRuta());
  const hoy = new Date(), fecha = hoy.getDate() + '-' + ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][hoy.getMonth()] + '-' + hoy.getFullYear();
  if (sesion.difMin != null && sesion.difMin !== sesion.difMax) { log('Fantasma: no se guarda, cambiaste la dificultad durante la salida (' + sesion.difMin + '–' + sesion.difMax + ' %).'); avisar('Esta salida no cuenta como fantasma ni récord de la ruta: cambiaste la dificultad.'); return; }   /* v233 */
  const difS = sesion.difMin ?? DIF_EF(), mismaDif = ant && (ant.dif ?? 100) === difS;
  const mejor = completa && (!ant || !ant.completa || (mismaDif && t < ant.t)), vale = mejor || (!completa && (!ant || !ant.completa));
  if (!vale) { log('Fantasma: tu mejor vuelta sigue siendo la de ' + ant.fecha + ' (' + hms(ant.t) + ').'); return; }
  try { localStorage.setItem(CLAVE(claveRuta()), JSON.stringify({ fecha, ts: new Date().toISOString(), t, completa, dif: difS, paso: PASO, d, bici: biciDe(USUARIO), tipo: tipoBici(biciDe(USUARIO)), rueda: sesion.tRodado ? Math.round(100 * (sesion.tRueda || 0) / sesion.tRodado) : 0 })); } catch(e) { log('Fantasma: no se ha podido guardar (' + e.message + ').'); return; }
  avisar(mejor ? '¡Nuevo mejor tiempo en esta ruta: ' + hms(t) + '! Será tu fantasma la próxima vez.' : 'Salida guardada como fantasma de esta ruta.');
}
function pintarListaRivales(){
  const L = $('listaRivales'); if (!L) return;
  const chip = (id, on, color, txt, sub, editable) => '<div class="chipRival ' + (on ? 'on' : 'off') + '" data-id="' + id + '" style="--c:' + color + '"><span class="pt"></span>' + txt + ' <small>' + sub + '</small>' + (editable ? '<button class="mini" data-ed="' + id + '" title="Cambiar">✎</button><button class="mini" data-bo="' + id + '" title="Borrar">✕</button>' : '') + '</div>';
  L.innerHTML = chip('fantasma', fantasmaActivo(), '#c9d1d9', '👻 Mi mejor vuelta', 'si ya has hecho esa ruta', false)
    + liebres.map(l => chip(l.id, l.activa, l.color, '🐇 ' + l.nombre, String(l.media).replace('.', ',') + ' w/kg · ' + String(l.min).replace('.', ',') + '–' + String(l.max).replace('.', ','), true)).join('')
    + '<button class="sec" id="bNuevaLiebre">+ Nueva liebre</button>'
    + (() => { const c = carreraConf(), gr = c.tipo === 'grupeta', n2 = x => String(x).replace('.', ',');
      return chip('carrera', c.activa, '#ffd33d', gr ? '🚴 Grupeta con bots' : '🏁 Carrera con bots', c.n + ' corredores · ' + (catDe(c.cat) ? catDe(c.cat).t + ' · ' : '') + (gr ? 'en ' + zonaActual().n + ' (' + n2(wkgZona(zonaActual())) + ' w/kg), te esperan y aflojan si te pasas de pulso' : (catCarrera(c) ? 'de ' + catCarrera(c).rango.replace('–', ' a ') : 'nivel ' + n2(c.nivel)) + ' w/kg · puertos, metas volantes y meta' + (c.espectador ? ' · 👀 SOLO MIRAS: corren Carlos y Susana' : '')), false)
      + '<span class="confCarrera"><select id="cTipo"><option value="carrera"' + (gr ? '' : ' selected') + '>Carrera</option><option value="grupeta"' + (gr ? ' selected' : '') + '>Grupeta tranquila</option></select>'
      + ' Corredores <select id="cN">' + [6, 24, 36, 48, 60].map(n => '<option' + (n === ([6, 24, 36, 48, 60].reduce((a, b) => Math.abs(b - c.n) < Math.abs(a - c.n) ? b : a)) ? ' selected' : '') + ' value="' + n + '">' + (n === 6 ? '6 · tú + 5 (corta)' : n === 60 ? '60 · todos' : n + ' · ' + n / 12 + ' por equipo') + '</option>').join('') + '</select>'
      + ' Categoría <select id="cCat"><option value="">A tu nivel' + (miNivel() ? ' (' + n2(miNivel()) + ' · ' + divisionDe(miNivel()).t + ')' : '') + '</option>' + CATEGORIAS.map(x => '<option value="' + x.n + '"' + (String(c.cat) === String(x.n) ? ' selected' : '') + '>' + x.n + ' · ' + x.t + ' · ' + x.rango + ' w/kg' + (catAuto() === x.n ? ' ← la tuya' : '') + '</option>').join('') + '</select>'
      + (gr ? ' Zona <select id="cZona">' + ZONAS.map(z => '<option value="' + z.n + '"' + (z === zonaActual() ? ' selected' : '') + '>' + z.n + ' · ' + z.txt + ' · ' + n2(wkgZona(z)) + ' w/kg</option>').join('') + '</select>'
            : ' Nivel <input id="cNivel" type="number" step="0.1" min="1" max="5" value="' + c.nivel + '" style="width:4.5em"> w/kg'
              + (c.nivelManual ? ' <small style="color:#d29922">a mano · el tuyo es ' + n2(miNivel() || c.nivel) + '</small> <button id="cNivelMio" class="sec" style="padding:2px 8px">↺ mi nivel</button>' : (catDe(c.cat) ? ' <small style="color:#8b949e">el medio de ' + catDe(c.cat).t + '</small>' : ' <small style="color:#8b949e">el tuyo (FTP / peso)</small>'))) + (gr ? '' : ' <label title="Pinchazos, cadena o averías: 1–2 por carrera"><input type="checkbox" id="cInc"' + (c.incidentes !== false ? ' checked' : '') + '> Incidentes</label> <span class="modoC" title="Solo miro: corren Carlos y Susana y tú miras; el botón de empezar arranca la carrera sin ti"><button type="button" data-m="0"' + (c.espectador ? '' : ' class="on"') + '>🚴 Corro yo</button><button type="button" data-m="1"' + (c.espectador ? ' class="on"' : '') + '>👀 Solo miro</button></span>') + '</span>'; })();
  L.querySelectorAll('.modoC button').forEach(b => b.onclick = e => { e.stopPropagation(); const c = carreraConf(); c.espectador = b.dataset.m === '1'; guardarCarrera(c); pintarListaRivales(); });
  modoBotonEmpezar();
  L.querySelectorAll('.chipRival').forEach(c => c.onclick = e => { if (e.target.closest('.mini')) return; const id = c.dataset.id;
    if (id === 'fantasma') { try { localStorage.setItem(CLAVE('simulador-fantasma-activo'), fantasmaActivo() ? '0' : '1'); } catch(e) {} }
    else if (id === 'carrera') { const c = carreraConf(); c.activa = !c.activa; guardarCarrera(c); if (typeof prepararRivales === 'function' && ruta.activa && !sesion.corriendo) prepararRivales(); }
    else { const l = liebres.find(x => x.id === id); l.activa = !l.activa; guardarLiebres(); }
    pintarListaRivales(); });
  L.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { const l = liebres.find(x => x.id === b.dataset.bo); if (confirm('¿Borrar «' + l.nombre + '»?')) { liebres = liebres.filter(x => x !== l); guardarLiebres(); pintarListaRivales(); } });
  L.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => abrirFormLiebre(liebres.find(x => x.id === b.dataset.ed)));
  $('bNuevaLiebre').onclick = () => abrirFormLiebre(null);
  const cambia = ev => { const c = carreraConf(); c.n = +$('cN').value; c.tipo = $('cTipo').value;
    if ($('cCat') && ev && ev.target === $('cCat')) { c.cat = $('cCat').value || null; c.nivelManual = false; const ca = catDe(c.cat); c.nivel = ca ? ca.mid : (miNivel() || c.nivel); guardarCarrera(c); pintarListaRivales(); if (ruta.activa && !sesion.corriendo) prepararRivales(); return; }
    if ($('cNivel')) { const v = Math.max(1, Math.min(5, +$('cNivel').value || c.nivel)), mi = miNivel(); c.nivel = v; c.nivelManual = !mi || Math.abs(v - mi) > 0.05; } if ($('cInc')) c.incidentes = $('cInc').checked; if ($('cZona')) c.zona = $('cZona').value;
    guardarCarrera(c); pintarListaRivales(); if (ruta.activa && !sesion.corriendo) prepararRivales(); };
  $('cN').onchange = cambia; $('cTipo').onchange = cambia; if ($('cCat')) $('cCat').onchange = cambia; if ($('cNivel')) $('cNivel').onchange = cambia; if ($('cZona')) $('cZona').onchange = cambia; if ($('cInc')) $('cInc').onchange = cambia;
  if ($('cNivelMio')) $('cNivelMio').onclick = () => { const c = carreraConf(); c.nivelManual = false; c.cat = null; c.nivel = miNivel() || c.nivel; guardarCarrera(c); pintarListaRivales(); if (ruta.activa && !sesion.corriendo) prepararRivales(); };
}
function abrirFormLiebre(l){ const F = $('formLiebre'); F.hidden = false; F.dataset.id = l ? l.id : '';
  $('lNombre').value = l ? l.nombre : 'Liebre ' + (liebres.length + 1); $('lMedia').value = l ? l.media : 1.7; $('lMax').value = l ? l.max : 3.0; $('lMin').value = l ? l.min : 1.3; $('lColor').value = l ? l.color : '#f0883e'; $('lAviso').textContent = ''; $('lNombre').focus(); }
$('bCancelarLiebre').onclick = () => $('formLiebre').hidden = true;
$('bGuardarLiebre').onclick = () => {
  const n = $('lNombre').value.trim() || 'Liebre', me = +$('lMedia').value, mx = +$('lMax').value, mi = +$('lMin').value;
  if (!(mi <= me && me <= mx) || me <= 0) { $('lAviso').textContent = 'Tiene que cumplirse: mínimo ≤ media ≤ máximo.'; return; }
  const id = $('formLiebre').dataset.id, l = id ? liebres.find(x => x.id === id) : null, datos = { nombre:n, media:me, max:mx, min:mi, color:$('lColor').value };
  if (l) Object.assign(l, datos); else liebres.push(Object.assign({ id:'l' + Date.now(), activa:true }, datos));
  guardarLiebres(); $('formLiebre').hidden = true; pintarListaRivales(); };
/* ---------- capa: el simulador nuevo manda (ruta, tus vatios, el tiempo) ---------- */
/* la ruta del viejo era un punto cada 10 m: { lat, lon, ele, pend, d } (y x, y del mundo nuevo para el ancho y el 3D) */
function rutaDesde(T, vueltas, nombre){ const M = C5.meta(), o = M.origen, P = [], n = Math.max(1, vueltas || 1), L = T.L * n;
  const en = s => { s = ((s % T.L) + T.L) % T.L; const S = T.S, Q = T.P; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const f = (s - S[lo]) / ((S[hi] - S[lo]) || 1), a = Q[lo], b = Q[hi]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f }; };
  for (let d = 0; d <= L + 0.01; d += 10) { const p = en(Math.min(d, L - 0.01)); P.push({ d, x: p.x, y: p.y, lat: o[0] + p.y / M.ky, lon: o[1] + p.x / M.kx, eleBruta: p.z }); }
  /* 10-dic (registro de Carlos en Majaelrayo: el grupo se clavaba en las rampas y bajaba a 57 km/h; «me escapo a 150 W»): faltaba copiar cómo el viejo prepara la ruta (cargarRuta, v287):
     altura promediada en ±300 m (±50 m en ciclocrós y critérium) y pendiente sobre 100 m, entre −15 y 20 %. Antes aquí iba sin suavizar, tramo a tramo de 10 m */
  const corto = /\bCX\b|crit[ée]rium|ciclocr/i.test(nombre || '') || !!(window.CIRC && CIRC.c && /^(cx|crit)/.test(CIRC.c.id || '')), W_ELE = corto ? 5 : 30, nP = P.length;
  for (let k = 0; k < nP; k++) { let s_ = 0, c_ = 0; for (let q = Math.max(0, k - W_ELE); q <= Math.min(nP - 1, k + W_ELE); q++) { s_ += P[q].eleBruta; c_++; } P[k].ele = s_ / c_; }
  for (let k = 0; k < nP; k++) { const a = P[Math.max(0, k - 5)], b = P[Math.min(nP - 1, k + 5)]; P[k].pend = b.d > a.d ? Math.max(-15, Math.min(20, (b.ele - a.ele) / (b.d - a.d) * 100)) : 0; }
  Object.assign(ruta, { activa: true, nombre: nombre || 'Ruta', pts: P, total: L, dist: 0, tramos: null, id: nombre || 'ruta', _curvas: null }); return ruta; }
/* tus vatios y tu sitio, cada paso del simulador nuevo */
function paso(dt, yo){ if (!sesion.corriendo || sesion.pausa) return;
  /* 10-dic (Carlos: «a 125 W los dejo tirados»): el motor leía el viento guardado del simulador VIEJO (los bots lo llevaban de cara aunque aquí eligieras «No»); ahora, el mismo viento que tú */
  try { const VV = window.VIENTO; viento.kmh = VV ? +VV.kmh || 0 : 0; if (VV && VV.desde != null) viento.desde = +VV.desde; } catch (e) { viento.kmh = 0; } sesion.tTotal += dt; sesion.tRodado += dt;
  vivo.w = yo.w || 0; vivo.tW = Date.now(); if (yo.p) { vivo.p = yo.p; vivo.tP = Date.now(); } velYo.v = yo.v || 0; velYo.t = performance.now(); YO_D = Math.max(0, Math.min(ruta.total, yo.d));   /* 10-dic (Carlos: «los bots a saltos adelante y atrás en cuanto me pongo con ellos»): como el viejo, para la carrera tu sitio avanza al ritmo del cálculo (4/s); el dibujo usa el de cada imagen */
  /* 10-dic: como el viejo (setInterval(paso, 250)): la carrera se calcula 4 veces por segundo con el tiempo acumulado; el dibujo, en cada imagen */
  ACUM += dt; if (ACUM < 0.25) return; const h = Math.min(ACUM, 2); ACUM = 0; ruta.dist = YO_D; moverRivales(h); }
let ACUM = 0, YO_D = 0;
function empezar(conf){ /* conf: { modo: 'grupeta'|'carrera'|'liebres', T, vueltas, nombre } */
  if (conf.modo === 'grupeta' || conf.modo === 'carrera') { const c = carreraConf(); c.activa = true; c.tipo = conf.modo; if (conf.n) c.n = conf.n; guardarCarrera(c); }
  if (conf.modo === 'liebres') { const c = carreraConf(); c.activa = false; guardarCarrera(c); }   /* 10-dic: liebres y fantasma, sin bots (como elegir «Liebres» en el viejo) */   /* como elegir en el viejo «Grupeta» o «Carrera» */
  if (conf.espect) { const c = carreraConf(); c.activa = true; c.tipo = 'carrera'; c.espectador = true; guardarCarrera(c); ESP.sigue = 'carlos'; }
  ACUM = 0; YO_D = 0;  rutaDesde(conf.T, conf.vueltas, conf.nombre); Object.assign(sesion, { corriendo: true, pausa: false, espect: !!conf.espect, tTotal: 0, tRodado: 0, incid: null, tLlegada: null, inicio: Date.now() });
  arrancarMiReserva();   /* 10-dic: como el viejo (v400: al empezar la ruta, arrancarMiReserva): sin esto la reserva no se calculaba ni salía */
  prepararRivales(); arrancarRivales(); return rivales.lista.length; }
function dibujar3D(dt){ if (!sesion.corriendo || !window.v3 || !window.v3.escena) return; DIB.on = true; v3.nImg++; v3.dVis = YO_D; try { moverRivales3D(dt, window.SEGUIR_D != null ? window.SEGUIR_D : YO_D); } catch (e) { window.GRUPO_ERROR_3D = String(e && e.stack || e).slice(0, 400); } }
function parar(){ for (const r of rivales.lista) { if (r.g && r.g.parent) r.g.parent.remove(r.g); if (r.coche && r.coche.g && r.coche.g.parent) r.coche.g.parent.remove(r.coche.g); } sesion.corriendo = false; rivales.lista = []; vivo.rebufo = 0; ruta.activa = false; DIB.on = false;
  /* 10-dic (Carlos: «ahora no borra el panel de posición en el pelotón… una y otra vez repetimos fallos»): al acabar, fuera de la pantalla (el viejo lo hacía al terminar la carrera) */
  { const O = document.getElementById('ordenes3d'); if (O) O.hidden = true; } carrera.orden = null;
  for (const id of ['rivales3d', 'rivalesFila']) { const x = document.getElementById(id); if (x) { x.innerHTML = ''; x.style.display = 'none'; } } }
/* 10-dic (Carlos: «¿dónde me ofrecerá las opciones de grupeta?»): las del viejo (corredores, categoría, zona o nivel, incidentes), con su misma clave */
const opciones = () => { const c = carreraConf(), ca = catDe(c.cat), z = zonaActual(); return { n: c.n, cat: c.cat || '', zona: z.n, incidentes: c.incidentes !== false, comida: !!c.comida, nivel: c.nivel, miNivel: miNivel(),
  zonas: ZONAS.map(x => ({ n: x.n, txt: x.txt, wkg: Math.round(wkgZona(x) * 10) / 10 })), categorias: CATEGORIAS.map(x => ({ n: x.n, t: x.t, rango: x.rango })), catTxt: ca ? ca.t : null, division: catAuto() ? catAuto() + ' ' + catDe(catAuto()).t + ', de ' + catDe(catAuto()).rango.replace('–', ' a ') : null }; };
const ponerOpcion = (k, v) => { const c = carreraConf(); if (k === 'n') c.n = +v; else if (k === 'cat') { c.cat = v ? +v : ''; c.nivelManual = false; } else if (k === 'zona') { c.zona = v; c.wkgG = null; } else if (k === 'incidentes') c.incidentes = v === 'si'; else if (k === 'comida') c.comida = v === 'si'; guardarCarrera(c); };   /* 11-dic: comer y beber (por defecto no) */
/* 10-dic: tu velocidad con bots, como en el viejo (velocidadRuta): la de equilibrio para tus vatios, la pendiente, tu rebufo y el viento, a la que se llega poco a poco
   (1 s desde parado, 2 s acelerando, 5 s frenando). El nuevo te movía con inercia y en cada bajada dejabas al grupo, que va con este modelo */
/* 10-dic noche (Carlos: «¿el freno en curvas y la dinámica de caídas están implementados?»): no lo estaban para ti. Ahora, tal cual el viejo (velocidadRuta, v213–v311):
   la pájara, el tope de la neutralizada, las curvas (aviso a 150 m; +15 % aguantas, hasta +40 % te sales 2 s, más al suelo; lluvia 8/28 %; bajando 5 puntos más estricto),
   y los frenos (unos 3 m/s²), que con grupo antes no hacían nada */
/* 11-dic (Carlos: «además del aviso de los narradores, una señal de curva a 150 m con la velocidad máxima de paso»): señal en pantalla, arriba a la izquierda, mientras dura la aproximación */
function senalCurva(o){ let S = document.getElementById('senalCurva'); if (!o) { if (S) S.style.display = 'none'; return; }
  if (!S) { S = document.createElement('div'); S.id = 'senalCurva'; S.style.cssText = 'position:fixed;left:24px;top:215px;z-index:1600;display:flex;align-items:center;gap:10px;background:rgba(13,17,23,.82);border-radius:14px;padding:10px 14px;font-family:Inter,system-ui,sans-serif;color:#fff;pointer-events:none'; document.body.appendChild(S); }
  const k = o.kmh + '|' + o.dcha + '|' + o.moj + '|' + Math.round(o.dd / 10);
  if (S.dataset.k !== k) { S.dataset.k = k; const fl = o.dcha ? '' : ' transform="translate(100 0) scale(-1 1)"';
    S.innerHTML = '<svg width="78" height="70" viewBox="0 0 100 90"><path d="M50 6 L95 84 L5 84 Z" fill="#fff" stroke="#d61f26" stroke-width="9" stroke-linejoin="round"/><g' + fl + '><path d="M42 72 L42 52 Q42 40 54 40 L58 40" fill="none" stroke="#111" stroke-width="7"/><path d="M56 30 L70 40 L56 50 Z" fill="#111"/></g></svg>'
      + '<svg width="70" height="70" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#fff" stroke="#d61f26" stroke-width="11"/><text x="50" y="64" text-anchor="middle" font-family="Arial" font-weight="900" font-size="' + (o.kmh >= 100 ? 34 : 42) + '" fill="#111">' + o.kmh + '</text></svg>'
      + '<div style="line-height:1.15"><div style="font-weight:800;font-size:22px">' + Math.max(0, Math.round(o.dd / 10) * 10) + ' m</div><div style="font-size:13px;color:#c5ccd3">curva peligrosa' + (o.moj ? ' · <b style="color:#58a6ff">mojado</b>' : '') + '</div></div>'; }
  S.style.display = 'flex'; }
window.senalCurvaSim = senalCurva;
const freno = { aviso: 0, n: 0 }, frenando = () => !!(window.FRENANDO_SIM && FRENANDO_SIM());
function vYoComoElViejo(w, v, dt){ velYo.v = v;
  if (sesion.incid && sesion.tTotal < sesion.incid.hasta) { const I = sesion.incid, t = sesion.tTotal - (I.ini ?? -9); if (I.tipo === 'caida' && I.v0 > 0 && t < 0.9) { velYo.v = Math.min(I.v0, 9) * (1 - t / 0.9); return velYo.v; } velYo.v = 0; return 0; }
  let obj = velocidadFisica(wGlucYo(w), pendAplicada(ruta.dist), vivo.rebufo, undefined, vientoCara(ruta.dist));   // v213: con pájara, tus vatios rinden menos
  if (neutralizada() && rivales.lista.length) { let cab = null; for (const r of rivales.lista) if (r.tipo !== 'fantasma' && r.d != null && (!cab || r.d > cab.d)) cab = r;
    if (cab && ruta.dist > cab.d - 15) { const tope = Math.max(1.5, (cab.v || velYo.v) + 0.5 * (cab.d - 3 - ruta.dist));   /* v302 (Carlos: «al principio sigue saliendo el temblor en carrera»): el tope era un interruptor (libre a 3 m de la cabeza, frenazo al llegar) y con muchos vatios entrabas y salías varias veces por segundo; ahora se ajusta poco a poco según te acercas */   // pasada la cabeza, pierdes hasta volver
      if (!carrera.avNeutra && Math.max(obj, velYo.v) > tope + 0.5) { carrera.avNeutra = true; aviso3d('🚩 Neutralizada: no se ataca hasta los ' + M_NEUTRA + ' m'); }
      obj = Math.min(obj, tope); velYo.v = Math.min(velYo.v, tope + 0.2); } }   // sin inercia: no te embalas por delante
  // v214: curvas en carrera. v311 (Carlos: «un % de exceso es salida de carretera para 2 segundos y hay que reacelerar… si nos pasamos mucho %, nos caemos, se para el muñeco»):
  //   en seco aguantas hasta un 15 % por encima de la velocidad de la curva; del 15 al 40 % te sales 2 s; más, al suelo. Con lluvia: 8 % y 28 %. Bajando, 5 puntos más estricto
  if (!sesion.espect && rivales.lista.some(r => r.tipo === 'bot')) { const C = curvaDelante(ruta.dist, 160);
    if (C && C.giro >= 80) { const gC = pendReal(C.d), baja = gC < -4, moj = llueve(), vM = C.vMax * (moj ? 0.8 : 1), tol = (moj ? 1.08 : 1.15) - (baja ? 0.05 : 0), lim = (moj ? 1.28 : 1.40) - (baja ? 0.05 : 0), vs = vM * tol, dd = C.d - ruta.dist;
      senalCurva(dd > 0 && dd <= 150 ? { dd, kmh: Math.round(vM * 3.6), moj, dcha: ((rumboEn(C.d + 20) - rumboEn(C.d - 20) + 540) % 360) - 180 > 0 } : null);
      // v215 (Carlos: «avisa 150 metros antes y el narrador avisa de que llega una curva peligrosa»): peligrosa = 110° o más, u 80° o más bajando
      if (dd > 12 && dd <= 150 && carrera.curvaAv !== C.d && (C.giro >= 110 || baja || moj || velYo.v > vs + 0.5)) { carrera.curvaAv = C.d; const kmh = Math.round(vM * 3.6), pasado = velYo.v * 3.6 > kmh + 3;
        aviso3d('↪️ Curva peligrosa a ' + Math.round(dd / 10) * 10 + ' m · se toma a ' + kmh + ' km/h' + (moj ? ' (mojado)' : '') + (pasado ? ' · ¡frena!' : ''), 3000);
        narrar('alta', '↪️ Atención: curva peligrosa a ' + Math.round(dd / 10) * 10 + ' metros' + (baja ? ', bajando' : '') + (moj ? ', con ' + firmeMojado(dd + ruta.dist) : '') + '. Se toma a unos ' + kmh + ' por hora' + (pasado ? '; vas a ' + Math.round(velYo.v * 3.6) + ', frena ya' : ''), 'curva'); }
      if (dd <= 6 && dd > -12 && velYo.v > vs && carrera.curvaLarga !== C.d && !sesion.incid && !carrera.salida) { carrera.curvaLarga = C.d; const entra = Math.round(velYo.v * 3.6), toma = Math.round(vM * 3.6), ex = Math.round((velYo.v / vM - 1) * 100), anG = anchoEn(ruta.dist);
        if (velYo.v / vM > lim) { const dur = 8 + Math.random() * 7; sesion.incid = { ini: sesion.tTotal, v0: velYo.v, hasta: sesion.tTotal + dur, tipo: 'caida', latAnt: carrera.yoLatObj || 0 }; carrera.yoLatObj = Math.max(0.3, anG - 0.8);
          narrar('alta', '🤕 ¡Al suelo! Entraste a ' + entra + ' km/h en una curva que se toma a ' + toma + ' (' + ex + ' % de más)' + (moj ? ' y con el suelo mojado' : '') + '. Te levantas en ' + Math.round(dur) + ' segundos', 'caidaYo'); aviso3d('🤕 ¡Caída!', 2500); }
        else { carrera.salida = { hasta: sesion.tTotal + 2, v: vM * 0.3, latAnt: carrera.yoLatObj || 0 }; carrera.yoLatObj = Math.max(0.3, anG - 0.15); velYo.v = Math.min(velYo.v, vM * 0.45); obj = Math.min(obj, carrera.salida.v);
          narrar('media', '↪️ ¡Te has salido! Entraste a ' + entra + ' km/h y se tomaba a ' + toma + ' (' + ex + ' % de más). A reacelerar para volver al grupo', 'largo'); aviso3d('↪️ ¡Te has salido de la carretera!', 2000); } } } }
  if (!(!sesion.espect && rivales.lista.some(r => r.tipo === 'bot')) || !curvaDelante(ruta.dist, 150) || curvaDelante(ruta.dist, 150).giro < 80 || curvaDelante(ruta.dist, 150).d <= ruta.dist) senalCurva(null);
  if (carrera.salida) { if (sesion.tTotal < carrera.salida.hasta) { obj = Math.min(obj, carrera.salida.v); velYo.v = Math.min(velYo.v, Math.max(carrera.salida.v, velYo.v - 4 * dt)); }
    else { carrera.yoLatObj = carrera.salida.latAnt; carrera.salida = null; } }
  /* 22-dic (Carlos, Casa de Campo: «las 3 veces que he tenido que frenar me he quedado casi a cero… no ha funcionado de un toque para bajar»): con el freno por toques (17-dic), aquí se frenaba a 3 m/s² todo el rato
     que duraba el aviso (más de 1 s por toque). Ahora cada toque baja lo suyo y ahí se queda (el objetivo lo lleva index: FRENO.obj) */
  const fo = window.FRENO_OBJ ? FRENO_OBJ() : null;
  if (fo != null) { obj = Math.min(obj, fo); if (velYo.v > fo + 0.1) freno.n += dt; if (performance.now() - freno.aviso > 900) { freno.aviso = performance.now(); aviso3d('🛑 Freno · ' + Math.round(Math.min(velYo.v, fo) * 3.6) + ' km/h', 1000); } }
  else if (frenando()) { const dec = 3 * dt; velYo.v = Math.max(0, velYo.v - dec); obj = Math.min(obj, velYo.v); freno.n += dt;   // v212: unos 3 m/s² (de 40 km/h a parado en ~4 s)
    if (performance.now() - freno.aviso > 900) { freno.aviso = performance.now(); aviso3d('🛑 Frenando · ' + Math.round(velYo.v * 3.6) + ' km/h', 1000); } }
  const tau = obj > velYo.v ? (velYo.v < 5.5 ? 1 : 2) : 5;
  { let dv = (obj - velYo.v) * Math.min(1, dt / tau); const pB = pendReal(ruta.dist); if (dv > 0 && pB < -2 && velYo.v > 3 && window.BAJADA_REAL !== false) dv = Math.min(dv, (0.8 + 9.81 * -pB / 100) * dt);   /* 22-dic: bajando se coge velocidad con lo que tira la cuesta, no de golpe (tras frenar se recuperaba antes de la curva) */ velYo.v += dv; }
  return velYo.v; }
/* 1-ene-2027 P224 (Carlos: «las caídas no salen muy bien»): antes el corredor se quedaba de pie y de golpe, apartado fuera del asfalto (entre vallas, árboles y farolas). Ahora se va al suelo de lado, resbala un poco, se queda tumbado junto al borde y se levanta */
const suaveC = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const poseCaida = (t, q) => Math.min(suaveC(t / 0.45), suaveC(q / 1.3));
window.GRUPO = { caida: () => { const I = sesion.incid; return I && I.tipo === 'caida' && !sesion.espect ? poseCaida(sesion.tTotal - I.ini, I.hasta - sesion.tTotal) : 0; },  miCategoria: () => { const n = catAuto(), x = catDe(n), w = FTP() / pesoCiclista(); return x ? { n, t: x.t, rango: x.rango, lo: x.lo, hi: x.hi, wkg: w, ftp: FTP(), kg: pesoCiclista() } : null; }, curvaCerca: () => { if (!sesion.corriendo || sesion.espect || !rivales.lista.some(r => r.tipo === 'bot')) return false; const C = curvaDelante(ruta.dist, 160); return !!(C && C.giro >= 80 && C.d - ruta.dist > -4); }, vYo: vYoComoElViejo, bici: () => ({ g: pendRodillo(ruta.dist), cw: Math.round(51 * (1 - (vivo.rebufo || 0))) }),   /* lo que el viejo mandaba a la bici (enviarPendiente) */ dbg: () => { const G = carrera.grupeta || {}; return { Gd: Math.round(G.d || 0), Gv: +((G.v || 0) * 3.6).toFixed(1), ajuste: +(carrera.ajuste ?? 1).toFixed(2), lento: +(carrera.lento || 0).toFixed(1), neutra: neutralizada(), turno: carrera.turnoYo || 0, wYo: Math.round(carrera.wYo || 0), wZona: wGrupeta() }; }, empezar, paso, parar, dibujar3D, puntoVia, opciones, ponerOpcion, peso: () => pesoCiclista(),
  colocarme: s => colocarmeEnGrupo(s), relevos: () => { if (rivales.lista.some(r => r.grupeta)) alternarRelevosYo(); else if (sesion.corriendo && !sesion.espect && rivales.lista.some(r => r.tipo === 'bot')) alternarRelevosCarrera(); else aviso3d('Relevos: en grupeta o en carrera'); }, pasar: () => pasarRelevo(), turnoMio: () => !!(carrera.turnoYo > 0 || (carrera.rc && carrera.rc.yoT > 0)), conBots: () => sesion.corriendo && rivales.lista.some(r => r.tipo === 'bot'), rutaDesde, rivales, carrera, ruta, sesion, vivo, velYo, clasificacion: () => clasificacion(), carreraConf: () => carreraConf(), AVISOS, CRONICA: () => carrera.cronica,
  /* 10-dic: la casilla RESERVA del viejo en el panel (reserva W′ y glucógeno) */ celdaReserva: () => { try { const r = miRes.wpMax && sesion.corriendo ? Math.max(0, miRes.wp) / miRes.wpMax : null, G = glucYo(); if (r == null && !G) return ''; return '<div class="hd" style="flex:1;align-items:stretch;min-width:0"><span class="et">RESERVA</span>' + (r != null ? '<b style="font-size:28px;white-space:nowrap">' + (miRes.vacia ? 'vacía' : Math.round(r * 100) + ' %') + '</b><span style="display:block;width:100%;max-width:120px;box-sizing:border-box;height:' + (G ? 5 : 6) + 'px;border-radius:3px;background:#2a323c;margin-top:' + (G ? 3 : 6) + 'px"><i style="display:block;height:100%;border-radius:3px;width:' + Math.round(r * 100) + '%;background:' + colorRes(miRes) + '"></i></span>' : '') + glucCelda(r == null) + '</div>'; } catch (e) { return ''; } }, nutri: b => nutriBoton(b), orden: o => darOrden(o), hayEquipo: () => hayEquipo(), pintarOrdenes: () => pintarOrdenes(),
  /* 10-dic: liebres (las del viejo, misma clave) y fantasma */ liebres: () => liebres.map(l => ({ id: l.id, nombre: l.nombre, media: l.media, color: l.color, activa: !!l.activa })),
  alternarLiebre: id => { const l = liebres.find(x => x.id === id); if (l) { l.activa = !l.activa; guardarLiebres(); } }, fantasma: () => fantasmaActivo(),
  ponerFantasma: si => { try { localStorage.setItem(CLAVE('simulador-fantasma-activo'), si ? '1' : '0'); } catch (e) {} },
  aparecer: ms => { const B = rivales.lista.filter(r => r.tipo === 'bot').sort((p, q) => (q.d || 0) - (p.d || 0)), t0 = performance.now(); B.forEach((r, i) => { r.aparece = ms ? t0 + 300 + i * ms / Math.max(1, B.length) : null; if (!ms && r.g) r.g.visible = true; }); },   /* 12-dic: en la cuenta atrás, de delante hacia atrás */
  espectador: () => !!(sesion.corriendo && sesion.espect), seguido: () => espSeguido(),
  cambiarSeguido: () => { const o = ['carlos', 'susana', 'cabeza', 'peloton']; ESP.sigue = o[(o.indexOf(ESP.sigue) + 1) % o.length]; const S = espSeguido(); return { sigue: ESP.sigue, nombre: S ? S.nombre : '' }; },
  guardarFantasmaYo: reg => { if (!ruta.activa || !reg || reg.length < 60) return false; sesion.registro = reg.map(r => ({ pausa: !!r.pausa, dist: r.dist })); try { guardarFantasma(); return true; } catch (e) { window.GRUPO_ERROR = 'fantasma: ' + String(e).slice(0, 200); return false; } } };
/* 10-dic: el panel de carrera y la clasificación llaman a estas funciones con onclick="…" (como en el viejo, donde eran globales); aquí van encerradas y no se veían */
try { Object.assign(window, { alternarClasif, alternarRelevosYo, cambiarZona, pasarRelevo }); } catch (e) {}
/* 10-dic (Carlos: «en el mapa no se ve dónde está cada uno, ni la distancia que se saca»): para el mapa del HUD, lo mismo que pintaba el viejo (v252):
   los grupos (cabeza, el tuyo y los de 3 o más) con su tiempo, o las liebres y el fantasma. rel = metros respecto a ti en la ruta */
/* 10-dic noche (Carlos: «en una carrera, seguir a… para ir a zonas de carrera que quiera ver: el avatar de Susana, un grupo que me sigue»): a quién puede ir la cámara */
window.GRUPO.seguirOpciones = () => { try { if (!sesion.corriendo || sesion.espect) return []; const B = rivales.lista.filter(r => r.tipo === 'bot' && !r.llego); if (!B.length) return [];
  const { G, iy } = calcularGrupos(), medio = g => g.m[g.m.length >> 1], out = [], su = B.find(b => b.avatar === 'susana');
  if (su) out.push({ k: 'susana', txt: 'Susana', r: su });
  const cab = B.reduce((a, b) => b.d > a.d ? b : a); out.push({ k: 'cabeza', txt: 'la cabeza', r: cab });   /* 10-dic noche (captura de Carlos: «no hay nadie más» con todos en un grupo): la cabeza siempre */
  if (iy > 0 && G[iy - 1] && G[iy - 1].cab !== cab) out.push({ k: 'delante', txt: 'el grupo de delante', r: medio(G[iy - 1]).yo ? G[iy - 1].cab : medio(G[iy - 1]) });
  if (G[iy + 1]) out.push({ k: 'detras', txt: 'el grupo de detrás', r: medio(G[iy + 1]).yo ? G[iy + 1].cab : medio(G[iy + 1]) });
  const gm = G.reduce((a, b) => b.n > a.n ? b : a); if (gm && gm.n >= 3 && !gm.yo) out.push({ k: 'peloton', txt: 'el pelotón', r: medio(gm) });
  const cola = B.reduce((a, b) => b.d < a.d ? b : a); if (cola !== cab) out.push({ k: 'cola', txt: 'el último', r: cola });
  return out.filter(o => o.r && !o.r.yo); } catch (e) { return []; } };
window.GRUPO.muneco = { cerca: K => ciclistaLigero(K), lejos: K => siluetaRival(K), cartel: (t, c) => cartelNombre(t, c), get escala() { return escRival(false); } }; /* 30-dic P194: ciclistas-libres.js */
window.GRUPO.mapaGrupos = () => { try { if (!sesion.corriendo) return null;
  if (rivales.lista.some(r => r.tipo === 'bot')) { const { G } = calcularGrupos(); return { grupos: G.map(g => ({ rel: (g.yo && !sesion.espect ? ruta.dist : g.cab.d) - ruta.dist, yo: !!g.yo, n: g.n, i: g.i, dif: g.dif })), quien: sesion.espect ? ((espSeguido() || {}).nombre || '').split(' ')[0] : 'Tú' }; }
  return { otros: rivales.lista.filter(r => !sesion.zwoRuta && (r.tipo === 'liebre' || r.tipo === 'fantasma')).map(r => ({ rel: Math.max(0, r.d || 0) - ruta.dist, color: r.color || '#c9d1d9' })) }; } catch (e) { return null; } };
})();
