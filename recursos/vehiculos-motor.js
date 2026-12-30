/* vehiculos-motor.js · 6-dic (Carlos: «¿podemos ver qué vehículos añadir?»)
   Tráfico del mundo nuevo con el generador de vehículos del 2-dic (recursos/veh-gen.js: turismos, furgoneta, tractor y moto, sin marcas).
   - Coches, furgonetas y motos van por la red, por su carril (a la derecha) y SOLO sobre asfalto (tipo 1); en los pueblos, más despacio.
   - Si alcanzan al ciclista, esperan detrás hasta que no viene nadie de frente y le adelantan por el otro carril.
   - Tractores, de vez en cuando, por las pistas de tierra y grava, a paso de tractor.
   - De noche (sol bajo el horizonte), faros y pilotos encendidos, con su mancha de luz en el asfalto. */
(function () {
  const hsh = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

  function iniciar(api) {
    const G = new THREE.Group(); G.name = 'vehículos'; api.G.add(G);
    const VG = window.VehGen, VIVOS = window.TRAFICO_VIVOS = [], PLANT = new Map(), CEL = new Map(), NODO = new Map(); let ridersNow = [], RED = null, A = null, noche = null, tSpawn = 0, sem = 1, tPausa = 0;
    /* ---- la red: longitudes acumuladas, rejilla de 500 m y nodos ---- */
    function preparar() { if (window.__TRAF_MS) __TRAF_MS.ult = 'preparar'; RED = api.red(); if (!RED || !RED.aristas) return false; A = RED.aristas.map((e, i) => { const P = e.p, S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); return { i, a: e.a, b: e.b, P, S, L: S[S.length - 1] }; });
      for (const e of A) { for (let k = 0; k < e.P.length; k += 4) { const c = Math.floor(e.P[k][0] / 500) + '_' + Math.floor(e.P[k][1] / 500); let L = CEL.get(c); if (!L) CEL.set(c, L = []); if (L[L.length - 1] !== e) L.push(e); } for (const n of [e.a, e.b]) { let L = NODO.get(n); if (!L) NODO.set(n, L = []); L.push(e); } }
      return true; }
    function punto(e, s) { s = Math.max(0, Math.min(e.L, s)); const S = e.S; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
      const p = e.P[lo], q = e.P[hi], f = (s - S[lo]) / ((S[hi] - S[lo]) || 1), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      return { x: p[0] + dx * f, y: p[1] + dy * f, z: p[2] + (q[2] - p[2]) * f, dx: dx / l, dy: dy / l, t: f < 0.5 ? p[3] : q[3], k: lo }; }
    const firmeOk = (v, t) => v.tractor ? (t === 1 || t === 2 || t === 4) : t === 1;
    /* ---- plantillas: unas cuantas de cada tipo, que se clonan (geometría compartida) ---- */
    /* 29-dic (Carlos: «pondría menos coches en general, están bien como detalle de tanto en tanto. Haz el resto de mejoras»): coches de recursos/coches-nuevos.js (pintura con reflejos,
       gente dentro, versión ligera de lejos, freno e intermitentes). Su compacto y el todoterreno siguen siendo los de antes. COCHES_VIEJOS = true vuelve a los otros */
    const CN = window.COCHES && !window.COCHES_VIEJOS ? window.COCHES : null, CAMPO = ['compacto', 'suv', 'utilitario', 'familiar', 'bicolor', 'viejo:corolla', 'todoterreno', 'furgoneta', 'berlina', 'reparto', 'conBicis', 'suv', 'viejo:landcruiser', 'compacto', 'equipo', 'autobus'], MADRID = ['taxi', 'autobus', 'taxi', 'compacto', 'suv', 'utilitario', 'berlina', 'furgoneta', 'familiar'];
    const enlaza = g => { g.traverse(o => { if (o.isGroup && o.children[0] && o.children[0].geometry && o.children[0].geometry.type === 'CylinderGeometry' && Math.abs(o.children[0].rotation.x - Math.PI / 2) < 1e-3) o.userData.rueda = o.children[0].geometry.parameters.radiusTop || 0.32; }); if (CN) try { const S = []; g.traverse(o => { if (o.userData.rueda || o.name === 'remolque') S.push(o); }); g.userData.fundido = CN.fundir(g, S); } catch (e) { window.errorFundir = String(e).slice(0, 200); } return g; };
    function plantilla(clase, n) { const k = clase + ':' + n; if (PLANT.has(k)) return PLANT.get(k); let g;
      if (clase === 'moto') g = enlaza(VG.moto(1000 + n, undefined, true)); else if (clase === 'tractor') g = enlaza(VG.tractor(2000 + n, ['solo', 'remolque', 'solo', 'remolque', 'pala'][n % 5]));
      else if (CN) { const t = n < CAMPO.length ? CAMPO[n] : MADRID[n - CAMPO.length]; g = /^viejo:/.test(t) ? enlaza(VG.turismo(n * 7919 + 13, t.slice(6))) : CN.modelo(t, n + 1); }
      else { const T = Object.keys(VG.TIPOS); g = VG.turismo(n * 7919 + 13, VG.ESPECIALES && n % 8 === 2 ? 'corolla' : VG.ESPECIALES && VG.ESPECIALES.landcruiser && n % 8 === 5 ? 'landcruiser' : n % 9 === 4 ? T.find(t => /reparto/.test(t)) || T[n % T.length] : T[n % T.length]); }   /* 8-dic: el modelo del coche de Carlos sale como uno más, en sus colores */
      if (!g.userData.nuevo) g.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); { const B = new THREE.Box3().setFromObject(g); g.userData.del = B.max.x; g.userData.atras = -B.min.x; }   /* 8-dic: lo que mide hacia delante y hacia atrás (el tractor con remolque, ~6 m detrás) */
      PLANT.set(k, g); return g; }
    function ruedas(g) { const L = []; g.traverse(o => { if (o.userData.rueda) L.push([o, o.userData.rueda]); else if (o.isGroup && o.children[0] && o.children[0].geometry && o.children[0].geometry.type === 'CylinderGeometry' && Math.abs(o.children[0].rotation.x - Math.PI / 2) < 1e-3) L.push([o, o.children[0].geometry.parameters.radiusTop || 0.32]); }); return L; }
    function crear(e, s, dir, clase) { const mad = api.enMadrid && (() => { const p = punto(e, s); return api.enMadrid(p.x, p.y); })(), u = hsh(sem++, 7), n = clase !== 'turismo' ? Math.floor(u * 6) : !CN ? Math.floor(u * 24) : mad && u < .3 ? CAMPO.length + Math.floor(u / .3 * MADRID.length) : Math.floor((mad ? (u - .3) / .7 : u) * (CAMPO.length - (mad ? 2 : 0))), g = plantilla(clase, n).clone(); G.add(g); VG.ponerNoche(!!noche, g); if (CN) CN.ponerNoche(!!noche, g);
      const vmax = clase === 'tractor' ? 6.5 + hsh(sem, 3) * 1.5 : clase === 'moto' ? 20 + hsh(sem, 4) * 6 : 15 + hsh(sem, 5) * 7;
      const v = { g, e, s, dir, clase, tractor: clase === 'tractor', vmax, vel: vmax, lat: 1.7, latObj: 1.7, R: ruedas(g), fin: false, del: g.userData.del || 2.3, atras: g.userData.atras || 2.3, rq: g.getObjectByName ? g.getObjectByName('remolque') : null, luzF: g.getObjectByName('freno'), luzI: g.getObjectByName('intI'), luzD: g.getObjectByName('intD'), tF: 0 }; if (g.userData.tipo === 'autobus') v.vmax = v.vel = Math.min(v.vmax, 15); VIVOS.push(v); colocar(v, 0); return v; }
    function soltar(v) { G.remove(v.g); v.fin = true; }
    /* ---- dónde está el ciclista ---- */
    const cicl = () => { const R = window.Rodar; if (R && R.pos && R.pos.x != null) return { x: R.pos.x, y: R.pos.y, v: R.v || 0, dx: Math.cos(R.rumbo || 0), dy: Math.sin(R.rumbo || 0) }; const d = api.donde(); return d ? { x: d[0], y: d[1], v: 0, dx: 1, dy: 0 } : null; };
    /* recorre la carretera 'dist' metros desde (e, s) en el sentido dir, siguiendo en cada cruce la que menos gira y tenga buen firme */
    function caminar(e, s, dir, dist, v) { for (let it = 0; it < 40; it++) { const resto = dir > 0 ? e.L - s : s; if (dist <= resto) return { e, s: s + dir * dist, dir }; dist -= resto;
        const nodo = dir > 0 ? e.b : e.a, fin = punto(e, dir > 0 ? e.L : 0); let mejor = null, mg = -2;
        for (const f of (NODO.get(nodo) || [])) { if (f === e) continue; const ini = f.a === nodo, p = punto(f, ini ? 3 : f.L - 3); if (!firmeOk(v, p.t)) continue; const cos = (ini ? p.dx : -p.dx) * fin.dx * dir + (ini ? p.dy : -p.dy) * fin.dy * dir; if (cos > mg) { mg = cos; mejor = [f, ini]; } }
        if (!mejor) return null; e = mejor[0]; dir = mejor[1] ? 1 : -1; s = mejor[1] ? 0 : e.L; } return null; }
    let rayos = 0; const dib = (x, y) => { if (!api.dibujado) return true; if (rayos >= 3) return false; rayos++; return api.dibujado(x, y); };   /* 8-dic: como mucho 3 rayos por intento (cada uno ~0,6 ms) */
    /* 30-dic P198 (Carlos: «o venga un grupo de 3, alguna moto»): de vez en cuando, detrás del primero vienen uno o dos más, a su paso; si es una moto, el grupo es de motos */
    function seguidos(v0, prob) { if (Math.random() > prob) return; const n = Math.random() < 0.5 ? 1 : 2, moto = v0.clase === 'moto'; let atr = v0.atras; for (let k = 1, d = 0; k <= n; k++) { d += atr + 10 + Math.random() * 14; const w = caminar(v0.e, v0.s, -v0.dir, d, { tractor: false }); if (!w) return; const p = punto(w.e, w.s); if (!firmeOk({ tractor: false }, p.t) || ridersNow.some(r => Math.hypot(r.x - p.x, r.y - p.y) < 80)) return;
        for (const v of VIVOS) if (v !== v0 && v.e === w.e && Math.abs(v.s - w.s) < 12) return; const v = crear(w.e, w.s, -w.dir, moto ? 'moto' : 'turismo'); v.vmax = v.vel = v0.vmax * (moto ? 1 : 0.98); atr = v.atras; } }
    /* 30-dic P198 (Carlos: «que de cuando en cuando pase un tractor que circule despacio y tenga que adelantarlo… también por carretera»): fuera de Madrid, uno cada 5-9 min, por tu carretera (asfalto o tierra), 230-320 m por delante y en tu sentido, a algo más de la mitad de tu velocidad. El adelantamiento es el de siempre */
    let tTractor = 60 + Math.random() * 90;
    function tractorDelante(c) { const no = q => { window.__TR_NO = q; return false; }; if (VIVOS.some(v => v.lento && !v.fin)) return no('ya hay'); rayos = 0; const cx = Math.floor(c.x / 500), cy = Math.floor(c.y / 500); let best = null, bd = 26; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const e of (CEL.get((cx + i) + '_' + (cy + j)) || [])) for (let k = 0; k < e.P.length; k++) { const d = Math.hypot(e.P[k][0] - c.x, e.P[k][1] - c.y); if (d < bd && firmeOk({ tractor: true }, punto(e, e.S[k]).t)) { bd = d; best = [e, e.S[k]]; } }
      if (!best) return no('sin carretera'); const q = punto(best[0], best[1]), dR = q.dx * c.dx + q.dy * c.dy >= 0 ? 1 : -1, w = caminar(best[0], best[1], dR, 230 + Math.random() * 90, { tractor: true }); if (!w) return no('sin salida'); const p = punto(w.e, w.s); if (!firmeOk({ tractor: true }, p.t)) return no('firme'); if (!dib(p.x, p.y)) return no('sin dibujar');
      for (const v of VIVOS) if (v.e === w.e && Math.abs(v.s - w.s) < 25) return no('coche'); const v = crear(w.e, w.s, w.dir, 'tractor'); v.lento = true; v.vmax = v.vel = Math.max(2.2, Math.min(5.5, c.v * 0.55)); return true; }
    function aparecer(c) { if (window.__TRAF_MS) __TRAF_MS.ult = 'aparecer'; rayos = 0; const cx = Math.floor(c.x / 500), cy = Math.floor(c.y / 500), cand = []; const madrid = api.enMadrid && api.enMadrid(c.x, c.y);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const e of (CEL.get((cx + i) + '_' + (cy + j)) || [])) cand.push(e);
      if (!cand.length) return; const tractor = hsh(sem++, 11) < (madrid ? 0 : 0.12), peri = !madrid && !!(window.C5 && C5.periM && C5.periM(c.x, c.y)), clase = tractor ? 'tractor' : Math.random() < (madrid || peri ? 0.16 : 0.09) ? 'moto' : 'turismo';
      /* 8-dic (Carlos: «han aparecido 3 y otro rato sin ninguno»): dos de cada tres salen en TU carretera: la mitad delante (300-600 m) viniendo de frente,
         la otra mitad detrás (200-320 m) alcanzándote. Se sigue la carretera por los cruces (la que menos gira), no en línea recta */
      if (hsh(sem++, 21) < (peri ? 0.88 : 0.67)) { let best = null, bd = 90; /* 30-dic P194: medido, yendo por carril bici casi todos los intentos caían en el propio carril y no salía nadie; ahora, la carretera más cercana a menos de 90 m */ for (const e of cand) for (let k = 0; k < e.P.length; k++) { const d = Math.hypot(e.P[k][0] - c.x, e.P[k][1] - c.y); if (d < bd && firmeOk({ tractor }, punto(e, e.S[k]).t)) { bd = d; best = [e, e.S[k]]; } }
        if (best) { const [e0, s0] = best, q = punto(e0, s0), dR = (q.dx * c.dx + q.dy * c.dy) >= 0 ? 1 : -1, delante = hsh(sem++, 22) < 0.5;
          const w = caminar(e0, s0, delante ? dR : -dR, delante ? 300 + hsh(sem++, 23) * 300 : 200 + hsh(sem++, 24) * 120, { tractor });
          if (w) { const p = punto(w.e, w.s); let ok = firmeOk({ tractor }, p.t) && !(tractor && p.t === 1 && !(api.enPueblo && api.enPueblo(p.x, p.y)));
            for (const v of VIVOS) if (v.e === w.e && Math.abs(v.s - w.s) < 40) ok = false;
            if (ok && !ridersNow.some(r => Math.hypot(r.x - p.x, r.y - p.y) < 80) && dib(p.x, p.y)) { const v0 = crear(w.e, w.s, -w.dir, clase); if (!tractor) seguidos(v0, madrid || peri ? 0.28 : 0.15); return; } } } }
      for (let intento = 0; intento < 60; intento++) { const e = cand[Math.floor(hsh(sem++, 13) * cand.length)], s = hsh(sem++, 14) * e.L, p = punto(e, s), d = Math.hypot(p.x - c.x, p.y - c.y);
        if (d < (tractor ? 180 : 260) || d > 650) continue; if (!firmeOk({ tractor }, p.t)) continue; if (tractor && p.t === 1 && !(api.enPueblo && api.enPueblo(p.x, p.y))) continue;   /* 8-dic (Carlos: «un tractor que circule por los pueblos con remolque, tanto en tierra como asfalto»): en asfalto, sólo saliendo de un pueblo */
        for (const v of VIVOS) if (v.e === e && Math.abs(v.s - s) < 40) return;
        if (ridersNow.some(r => Math.hypot(r.x - p.x, r.y - p.y) < 80)) continue;
        if (!dib(p.x, p.y)) continue;   /* 8-dic: sólo donde la carretera y el terreno fino ya están dibujados (si no, salía sobre la hierba o hundido) */   /* 8-dic: nunca aparece encima de un ciclista */
        const dir = hsh(sem++, 15) < 0.5 ? 1 : -1; crear(e, s, dir, clase); return; } }
    /* ---- al llegar al final de una arista, sigue por otra del mismo nodo que tenga buen firme (la que menos gire) ---- */
    function siguiente(v) { const e = v.e, nodo = v.dir > 0 ? e.b : e.a, fin = punto(e, v.dir > 0 ? e.L : 0); let mejor = null, mg = -2;
      for (const f of (NODO.get(nodo) || [])) { if (f === e) continue; const ini = f.a === nodo, p = punto(f, ini ? 3 : f.L - 3); if (!firmeOk(v, p.t)) continue; const dx = ini ? p.dx : -p.dx, dy = ini ? p.dy : -p.dy, cos = dx * fin.dx * v.dir + dy * fin.dy * v.dir;
        if (cos > mg) { mg = cos; mejor = [f, ini]; } }
      if (!mejor) return false; v.e = mejor[0]; v.dir = mejor[1] ? 1 : -1; v.s = mejor[1] ? 0 : v.e.L; return true; }
    function colocar(v, dt) { const p = punto(v.e, v.s), dx = p.dx * v.dir, dy = p.dy * v.dir; v.p = p; v.dx = dx; v.dy = dy;
      const x = p.x + dy * v.lat, y = p.y - dx * v.lat;   /* a la derecha de su marcha */
      v.g.position.set(x, p.z + 0.03, -y); if (api.dibujado) { const k = (v.kv = (v.kv || 0) + 1); if (k % 10 === 1) v.g.visible = !!api.dibujado(p.x, p.y); }   /* donde aún no está dibujada la carretera, no se ve */ let hh = Math.atan2(dy, dx); if (v.giro > 0) { const f = Math.max(0, v.giro / 3); hh = hh + Math.PI * f * (v.dir > 0 ? 1 : -1); } const sa = Math.max(0, Math.min(v.e.L, v.s + 1.6 * v.dir)), sb = Math.max(0, Math.min(v.e.L, v.s - 1.6 * v.dir)), pa = punto(v.e, sa), pb = punto(v.e, sb), dd = Math.abs(sa - sb);
      const cab = dd > 0.5 ? Math.atan((pa.z - pb.z) / dd) : 0; v.g.position.y = (pa.z + pb.z) / 2 + 0.03; v.g.rotation.set(0, hh, v.giro > 0 ? 0 : cab); v.x = x; v.y = y;   /* 9-dic (Carlos: «los coches llevan las ruedas levantadas en los puertos»): cabecea con la pendiente, apoyado en los dos ejes */
      /* 8-dic (Carlos: «¿puedes hacer que gire el remolque?»): el remolque gira en el enganche; su eje sigue al enganche como en uno de verdad
         (en las curvas se cierra hacia dentro y se endereza al salir). Tope de 80° para que no se cruce contra el tractor */
      if (v.rq) { const hx = v.rq.position.x, D = v.rq.userData.D || 3, Hx = x + Math.cos(hh) * hx, Hy = y + Math.sin(hh) * hx;
        let tt = v.ta ? Math.atan2(Hy - v.ta[1], Hx - v.ta[0]) : hh, rel = Math.atan2(Math.sin(tt - hh), Math.cos(tt - hh)); rel = Math.max(-1.4, Math.min(1.4, rel)); tt = hh + rel;
        v.ta = [Hx - D * Math.cos(tt), Hy - D * Math.sin(tt)]; v.rq.rotation.y = rel; }
      if (dt) for (const [w, r] of v.R) w.rotation.z -= v.vel * dt / r; }
    /* ---- cada fotograma ---- */
    /* 8-dic (Carlos: «están volviendo los saltos adelante y atrás»): medido, fabricar un modelo de vehículo la primera vez que sale paraba el dibujo hasta 93 ms.
       Ahora se fabrican todos de una vez al arrancar (con la pantalla de carga) y rodando ya sólo se copian */
    { const t0 = performance.now(); try { for (let n = 0; n < (CN ? CAMPO.length + MADRID.length : 24); n++) plantilla('turismo', n); for (let n = 0; n < 6; n++) { plantilla('moto', n); plantilla('tractor', n); } } catch (e) {} window.__TRAF_FAB = Math.round(performance.now() - t0); }
    let tA = performance.now();
    const MS = (window.__TRAF_MS = { n: 0, max: 0, sobre8: 0, sobre16: 0, total: 0 }); function paso() { const t0 = performance.now(); try { paso0(); } finally { const d = performance.now() - t0; if (d > 16) (MS.lentos = MS.lentos || []).push([MS.n, Math.round(d), MS.ult || '']); MS.ult = ''; MS.n++; MS.total += d; if (d > MS.max) MS.max = d; if (d > 8) MS.sobre8++; if (d > 16) MS.sobre16++; } }
    function paso0() { requestAnimationFrame(paso); const t = performance.now(), dt = Math.min(0.1, (t - tA) / 1000); tA = t; if (!A && !preparar()) return; if (!G.visible) return; const c = cicl(); if (!c) return; const riders = [c]; ridersNow = riders; try { if (window.CICLISTAS) for (const r of window.CICLISTAS()) if (r && r.x != null) riders.push({ x: r.x, y: r.y, v: r.v || 0, dx: r.dx != null ? r.dx : 1, dy: r.dy || 0 }); } catch (e) {}
      const madrid = api.enMadrid && api.enMadrid(c.x, c.y), peri = !madrid && !!(window.C5 && C5.periM && C5.periM(c.x, c.y)) /* 30-dic P198 (Carlos: «voy por la carretera de Cerceda y apenas he visto coches»): de 13 a 43 km de Sol, 5 coches y pausas cortas; más lejos sigue en 2 */, objetivo = CN ? (madrid ? 7 : peri ? 7 : 2) : madrid ? 6 : 4; /* 30-dic P194 (Carlos: «no he visto muchos… quizá nos hemos pasado en quitar coches»): de 3 y 1 a 7 y 2, y con menos pausa */   /* 8-dic: antes 10 y 4 (Carlos: pocos coches); 14-dic (Carlos: «hay que meter menos coches, la mitad de los que hay al menos»): de 12 y 8 a 6 y 4 */
      /* 10-dic (Carlos: «en los ciclocrós y critérium quita los coches de las carreteras»): en esos circuitos la calle está cortada: ni salen coches ni se quedan */
      const cortada = (() => { try { const K = window.CIRC; return !!(K && K.activo && K.c && /^(cx|crit)/i.test(K.c.id || '')) || !!(window.GRUPO && GRUPO.sesion && GRUPO.sesion.corriendo) || !!(K && K.activo && window.PTD && /^(liebres|grupeta|carrera|ver)$/.test(PTD.modo || ''));   /* 11-dic (Carlos: «los coches atraviesan personas y vallas» en la salida): también mientras esperas en la salida */ /* 10-dic: con grupeta o carrera, el pelotón ocupa la carretera: coches solo rodando solo */ } catch (e) { return false; } })();
      if (cortada) { for (const v of VIVOS) if (!v.fin) soltar(v); }
      /* 29-dic: de uno en uno y con pausas: fuera de Madrid, entre 50 y 130 s sin ninguno tras irse el anterior; en Madrid, entre 12 y 35 s. TRAFICO_PAUSA (1 = así; 0.5, el doble de coches; 2, la mitad) */
      if (!madrid && !cortada && c.v > 2) { tTractor -= dt; if (tTractor <= 0) tTractor = tractorDelante(c) ? 300 + Math.random() * 240 : 10; } for (const v of VIVOS) if (v.lento && !v.fin) { const ax = v.x - c.x, ay = v.y - c.y, ad = ax * c.dx + ay * c.dy; if (ad > 0 && ad < 350 && c.v > 1.5) v.vmax += (Math.max(1.8, Math.min(5.5, c.v * 0.55)) - v.vmax) * Math.min(1, dt * 0.3); } /* mientras lo tienes delante va siempre más despacio que tú, también cuesta arriba */
      if (tPausa > 0) tPausa -= dt; if ((tSpawn -= dt) <= 0) { tSpawn = 1.2; if (VIVOS.length - VIVOS.filter(v => v.lento).length < objetivo && !cortada && !(tPausa > 0)) { const n0 = VIVOS.length; aparecer(c); if (VIVOS.length > n0 && CN) tPausa = (madrid ? 3 + hsh(sem++, 31) * 7 : peri ? 5 + hsh(sem++, 31) * 9 : 12) * (window.TRAFICO_PAUSA || 1); }
        const n = api.esNoche ? api.esNoche() : false; if (n !== noche) { noche = n; for (const v of VIVOS) { VG.ponerNoche(n, v.g); if (CN) CN.ponerNoche(n, v.g); } } }
      for (const v of VIVOS) { if (v.fin) continue;
        const dc = Math.hypot(v.x - c.x, v.y - c.y); if (dc > (CN ? 700 : 900)) { soltar(v); if (CN && !madrid && !peri) tPausa = (22 + hsh(sem++, 32) * 35) * (window.TRAFICO_PAUSA || 1); continue; }
        let vObj = v.vmax; if (!v.tractor && api.enPueblo(v.x, v.y)) vObj = Math.min(vObj, 11); if (v.tractor && v.p && v.p.t !== 1) vObj = Math.min(vObj, 4.5);   /* tractor: ~25 km/h en asfalto, ~16 por tierra */
        /* 8-dic (Carlos: «a mí me adelantaba, pero a los bots los pasaba por encima»): cualquier ciclista —tú y los demás que haya (window.CICLISTAS)—
           que vaya delante en su carril: si el otro carril está libre (ni coches ni ciclistas de frente en 160 m) le adelanta por el otro carril y no vuelve
           hasta haberle pasado 10 m; si no, se queda detrás a su ritmo. Nunca se le echa encima */
        /* 8-dic: con un paso a nivel cerrándose o cerrado a menos de 150 m, no empieza a adelantar (si no, se paraba en la barrera delante del ciclista recién adelantado) */
        let pnDelante = false; if (window.TR && TR.pn && TR.pnHechos) for (const [i, Gp] of TR.pnHechos) { const U = Gp.userData; if (!U || !(U.ang > 0.03)) continue; const q = TR.pn[i], qx = q.x - v.x, qy = q.y - v.y, qa = qx * v.dx + qy * v.dy; if (qa > 0 && qa < 150 && Math.abs(qx * v.dy - qy * v.dx) < 12) pnDelante = true; }
        v.latObj = 1.7; let r0 = null, a0 = 1e9;
        for (const r of riders) { const rx = r.x - v.x, ry = r.y - v.y, ade = rx * v.dx + ry * v.dy, lado = Math.abs(rx * v.dy - ry * v.dx), mismo = v.dx * r.dx + v.dy * r.dy > 0.3;
          if (mismo && ade > -(v.atras + 8) && ade < 50 && lado < 6 && ade < a0) { a0 = ade; r0 = r; } }
        if (r0) { let libre = !pnDelante && v.vmax > Math.max(0, r0.v) + 3;   /* 8-dic: sólo si va claramente más rápido (un tractor no adelanta a un ciclista que va casi a su paso) */
          const tramo = Math.min(400, Math.max(160, (v.atras + v.del + 20) / Math.max(1, v.vmax - Math.max(0, r0.v)) * 30));   /* lo que tarda en pasarle × lo que recorre uno que venga de frente */
          for (const o of VIVOS) if (o !== v && !o.fin) { const ox = o.x - v.x, oy = o.y - v.y, oa = ox * v.dx + oy * v.dy; if (oa > -5 && oa < tramo && o.dx * v.dx + o.dy * v.dy < -0.5 && Math.abs(ox * v.dy - oy * v.dx) < 8) libre = false; }
          for (const r of riders) { const rx = r.x - v.x, ry = r.y - v.y, ra = rx * v.dx + ry * v.dy; if (ra > -5 && ra < 120 && r.dx * v.dx + r.dy * v.dy < -0.3 && Math.abs(rx * v.dy - ry * v.dx) < 8) libre = false; }
          if (libre || (a0 < 6 && v.lat < 1.2)) { v.latObj = -1.8; if (v.lat > -0.6 && a0 > 0 && a0 < 12) vObj = Math.min(vObj, Math.max(0, r0.v)); }   /* fuera de su carril y a su altura: termina de pasarle; y no se le acerca hasta estar en el otro carril */
          else if (v.lat < 1.2) vObj = Math.min(vObj, Math.max(0, r0.v) * 0.7);   /* fuera de su carril y él delante: frena y entra detrás */
          else if (a0 > -3) vObj = Math.min(vObj, Math.max(0, r0.v) * (a0 < 8 ? 0.6 : a0 < 15 ? 0.95 : 1.15) + (a0 > 20 ? 3 : 0)); }
        for (const r of riders) { const rx = r.x - v.x, ry = r.y - v.y, ade = rx * v.dx + ry * v.dy, lado = Math.abs(rx * v.dy - ry * v.dx); if (ade > 0 && ade < 7 && lado < 1.7) vObj = Math.min(vObj, Math.max(0, r.v) * 0.5); }   // red de seguridad
        { const fin = v.dir > 0 ? v.e.L - v.s : v.s; if (fin < 40) { const nodo = v.dir > 0 ? v.e.b : v.e.a; let sigue = false; for (const f of (NODO.get(nodo) || [])) if (f !== v.e && firmeOk(v, punto(f, f.a === nodo ? 3 : f.L - 3).t)) sigue = true; if (!sigue) vObj = Math.min(vObj, 2.5 + fin * 0.35); } }   /* frena antes de dar la vuelta */
        /* paso a nivel con la barrera bajando o bajada: para 9 m antes */
        if (window.TR && TR.pn && TR.pnHechos) for (const [i, Gp] of TR.pnHechos) { const U = Gp.userData; if (!U || !(U.ang > 0.03)) continue; const q = TR.pn[i], qx = q.x - v.x, qy = q.y - v.y, qa = qx * v.dx + qy * v.dy;
          if (qa > 3 && qa < 70 && Math.abs(qx * v.dy - qy * v.dx) < 12) { vObj = Math.min(vObj, Math.max(0, qa - 9) * 0.6); if (!(r0 && a0 < 4)) v.latObj = 1.7; } }   /* y vuelve a su carril para esperar */
        /* 8-dic: al vehículo lento de delante (el tractor) le adelanta como a un ciclista: sólo con el otro carril libre en 220 m; si no, espera detrás a su paso.
           Si ya ha salido y aparece alguien de frente antes de ponerse a su altura, aborta y vuelve detrás. No vuelve a su carril hasta haberle pasado entero. */
        let o0 = null;
        if (!v.tractor) { let b0 = 1e9; for (const o of VIVOS) if (o !== v && !o.fin && o.vmax < v.vmax * 0.6) { const ox = o.x - v.x, oy = o.y - v.y, ade = ox * v.dx + oy * v.dy, lado = Math.abs(ox * v.dy - oy * v.dx);
            if (o.dx * v.dx + o.dy * v.dy > 0.3 && ade > -(o.del + v.atras + 6) && ade < 70 && lado < 6 && ade < b0) { b0 = ade; o0 = o; } }
          if (o0) { const hueco = b0 - o0.atras - v.del; let libre = !pnDelante;
            for (const o of VIVOS) if (o !== v && o !== o0 && !o.fin) { const ox = o.x - v.x, oy = o.y - v.y, oa = ox * v.dx + oy * v.dy; if (oa > -5 && oa < 220 && o.dx * v.dx + o.dy * v.dy < -0.5 && Math.abs(ox * v.dy - oy * v.dx) < 8) libre = false; }
            for (const r of riders) { const rx = r.x - v.x, ry = r.y - v.y, ra = rx * v.dx + ry * v.dy; if (ra > -5 && ra < 160 && Math.abs(rx * v.dy - ry * v.dx) < 8 && (r.dx * v.dx + r.dy * v.dy < -0.3 || (ra > hueco - 2 && ra < b0 + o0.del + 15))) libre = false; }   /* ni ciclistas de frente, ni uno delante del tractor */
            { const fin = v.dir > 0 ? v.e.L - v.s : v.s, nodo = v.dir > 0 ? v.e.b : v.e.a; if (fin < 200 && !(NODO.get(nodo) || []).some(f => f !== v.e && firmeOk(v, punto(f, f.a === nodo ? 3 : f.L - 3).t))) libre = false; }   /* no empieza si el asfalto se acaba enseguida */
            if (libre || (v.lat < 1.2 && hueco < 2)) v.latObj = -1.8;
            else if (v.lat < 1.2) { if (!r0) v.latObj = 1.7; vObj = Math.min(vObj, o0.vel * 0.8); }
            else vObj = Math.min(vObj, Math.max(0, o0.vel) * (hueco < 6 ? 0.6 : hueco < 12 ? 0.95 : 1.1) + (hueco > 20 ? 3 : 0)); } }
        /* el de delante en su carril: no se le echa encima (contando lo que mide cada uno; al que está adelantando no le frena el de su carril) */
        for (const o of VIVOS) if (o !== v && o !== o0 && !o.fin && o.e === v.e && o.dir === v.dir && !(v.lat < 1.2 && o.lat > 1.2)) { const g = (o.s - v.s) * v.dir - o.atras - v.del + 4.4; if ((o.s - v.s) * v.dir > 0 && g < 25) vObj = Math.min(vObj, o.vel * (g < 12 ? 0.8 : 1)); }
        /* 8-dic: si delante hay alguien dando la media vuelta, para y espera a que termine */
        for (const o of VIVOS) if (o !== v && !o.fin && o.giro > 0) { const ox = o.x - v.x, oy = o.y - v.y, oa = ox * v.dx + oy * v.dy; if (oa > 0 && oa < 90 && Math.abs(ox * v.dy - oy * v.dx) < 8) { const h = Math.max(0, oa - o.atras - o.del - v.del - 3); vObj = Math.min(vObj, h * 0.5); v.vel = Math.min(v.vel, Math.sqrt(2 * 4 * h)); } }   /* frenada firme (4 m/s²) */
        if (v.giro > 0) { v.giro -= dt; vObj = Math.min(vObj, 2.5); }
        if (v.luzF) { if (vObj < v.vel - 0.8) v.tF = 0.5; else v.tF -= dt; v.luzF.visible = v.tF > 0; const par = (t / 1000) % 0.72 < 0.4; v.luzI.visible = par && (v.giro > 0 || (v.latObj < 0 && v.lat > -1.4)); v.luzD.visible = par && !(v.giro > 0) && v.latObj > 0 && v.lat < 1.2; }   /* frena: luz roja; sale a adelantar: intermitente izquierdo; vuelve a su carril: el derecho */
        v.vel += (vObj - v.vel) * Math.min(1, dt * (vObj < v.vel ? 1.5 : 0.6)); v.lat += (v.latObj - v.lat) * Math.min(1, dt * 0.9);
        v.s += v.vel * dt * v.dir;
        /* 8-dic (Carlos: «si acaba la carretera por conectar con un carril bici o tierra, gira 180 grados, no desaparece»): media vuelta despacio, cruzando al otro carril */
        const cerca15 = () => riders.some(r => Math.hypot(r.x - v.x, r.y - v.y) < 15) || VIVOS.some(o => { if (o === v || o.fin) return false; const ox = o.x - v.x, oy = o.y - v.y, oa = ox * v.dx + oy * v.dy, ol = Math.abs(ox * v.dy - oy * v.dx);
            if (oa < 0 && ol < 2.5 && o.dx * v.dx + o.dy * v.dy > 0.5) return false; return Math.hypot(ox, oy) < o.atras + o.del + v.atras + 12; }),   /* 8-dic: ni con otro vehículo cerca (salvo el que espera detrás de él) */ mediaVuelta = () => { v.h0 = Math.atan2(v.dy, v.dx); v.dir = -v.dir; v.lat = -v.lat; v.latObj = 1.7; v.giro = 3; v.vel = Math.min(v.vel, 2.5); };
        if (v.s < 0 || v.s > v.e.L) { const resto = v.s < 0 ? -v.s : v.s - v.e.L; if (!siguiente(v)) { v.s = Math.max(0, Math.min(v.e.L, v.s)); if (cerca15()) v.vel = 0; else mediaVuelta(); } else v.s += resto * v.dir; }   /* con un ciclista al lado, espera para dar la vuelta */
        { const p = punto(v.e, v.s); if (!firmeOk(v, p.t) && !(v.giro > 0)) { v.s -= v.vel * dt * v.dir * 1.5; if (cerca15()) v.vel = 0; else mediaVuelta(); } }
        colocar(v, dt); }
      for (let i = VIVOS.length - 1; i >= 0; i--) if (VIVOS[i].fin) VIVOS.splice(i, 1);
      if (api.info) api.info({ vehiculos: VIVOS.length }); }
    requestAnimationFrame(paso);
    return { grupo: G, lista: () => VIVOS.map(v => [v.clase, Math.round(v.vel * 3.6), Math.round(v.x), Math.round(v.y)]) }; }
  window.TRAFICO = { iniciar };
})();
