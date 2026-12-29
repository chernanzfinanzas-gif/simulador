/* senales-motor.js (9-dic-2026) — Carlos: «quitamiedos, señales de tráfico… las de velocidad, la velocidad de paso de curva porque hay que frenar para no salirse de trazada
   ni caerse; es una parte de dinámica, pero alguna señal genérica se puede poner».
   Alrededor de la bici (700 m), por la red de carreteras asfaltadas:
   - CURVAS: cada arista se recorre cada 5 m; el radio sale del giro en 30 m. Velocidad aconsejada para una bici sin perder la trazada: v = √(a·R) con a = 4 m/s²
     (≈ 22° de inclinación), redondeada a 10 km/h por abajo. Se guardan en window.CURVAS (arista, s0, s1, R, v, lado) para la dinámica de carrera.
   - SEÑALES: curva peligrosa (triángulo) + velocidad aconsejada (cuadrado azul) unos 70 m antes de cada curva de ≤ 60 km/h, en cada sentido y a su derecha;
     límite 50 al entrar en un pueblo; 90 (60 si la carretera es revirada) cada ~2 km; «ciclistas» y «animales» cada 3-4 km.
   - QUITAMIEDOS: bionda en el lado de fuera de las curvas de radio < 150 m y donde el suelo cae más de 2,5 m junto a la calzada. Nunca en pueblos ni junto a los cruces. */
window.SENALES = (function () {
  const R0 = 700, REHACER = 200, A_LAT = 4, PASO = 5;
  const MUN = { g: null, x: null, y: null }, CURVAS = window.CURVAS = [];
  const azar = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  let TX = null, MAT = null, GEO = null;
  function lienzo(f) { const c = document.createElement('canvas'); c.width = c.height = 256; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const tri = (g, curva, lado) => { g.beginPath(); g.moveTo(128, 14); g.lineTo(244, 222); g.lineTo(12, 222); g.closePath(); g.fillStyle = '#c8101a'; g.fill(); g.beginPath(); g.moveTo(128, 52); g.lineTo(212, 204); g.lineTo(44, 204); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#111'; g.strokeStyle = '#111'; curva(g, lado); };
  function texturas() { if (TX) return TX; TX = {};
    const limite = n => lienzo(g => { g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fillStyle = '#c8101a'; g.fill(); g.beginPath(); g.arc(128, 128, 92, 0, 7); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#111'; g.font = 'bold 104px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 134); });
    for (const n of [50, 60, 90]) TX['lim' + n] = limite(n);
    for (const n of [20, 30, 40, 50, 60]) TX['acon' + n] = lienzo(g => { g.fillStyle = '#1f4fa8'; g.fillRect(8, 8, 240, 240); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(20, 20, 216, 216); g.fillStyle = '#fff'; g.font = 'bold 120px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 136); });
    for (const lado of [1, -1]) TX['curva' + lado] = lienzo(g => tri(g, (g, s) => { g.lineWidth = 14; g.beginPath(); g.moveTo(128 - 18 * s, 196); g.lineTo(128 - 18 * s, 140); g.quadraticCurveTo(128 - 18 * s, 100, 128 + 26 * s, 92); g.stroke(); g.beginPath(); g.moveTo(128 + 44 * s, 92); g.lineTo(118 + 14 * s, 74); g.lineTo(118 + 14 * s, 110); g.closePath(); g.fill(); }, lado));
    TX.ciclistas = lienzo(g => tri(g, g => { g.lineWidth = 7; for (const x of [96, 160]) { g.beginPath(); g.arc(x, 176, 20, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(96, 176); g.lineTo(122, 148); g.lineTo(160, 176); g.moveTo(122, 148); g.lineTo(150, 146); g.lineTo(140, 120); g.stroke(); g.beginPath(); g.arc(132, 104, 9, 0, 7); g.fill(); }));
    TX.animales = lienzo(g => tri(g, g => { g.beginPath(); g.ellipse(120, 160, 40, 18, 0, 0, 7); g.fill(); g.fillRect(86, 166, 8, 34); g.fillRect(146, 166, 8, 34); g.beginPath(); g.moveTo(154, 150); g.lineTo(178, 112); g.lineTo(190, 118); g.lineTo(168, 158); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(182, 112); g.lineTo(176, 88); g.moveTo(186, 112); g.lineTo(198, 92); g.stroke(); }));
    return TX; }
  function materiales() { if (MAT) return MAT; const T = texturas(); MAT = { poste: new THREE.MeshLambertMaterial({ color: 0x9aa0a6 }), dorso: new THREE.MeshLambertMaterial({ color: 0x8a8f94 }), bionda: new THREE.MeshPhongMaterial({ color: 0xb8bec4, shininess: 60, specular: 0x777777, side: THREE.DoubleSide }), postB: new THREE.MeshLambertMaterial({ color: 0x7d8288 }) };
    for (const k in T) MAT[k] = new THREE.MeshLambertMaterial({ map: T[k], alphaTest: 0.5, transparent: false }); return MAT; }
  function geos() { if (GEO) return GEO; GEO = { poste: new THREE.CylinderGeometry(0.035, 0.035, 1, 8).translate(0, 0.5, 0), placa: new THREE.PlaneGeometry(0.7, 0.7), postB: new THREE.BoxGeometry(0.1, 1, 0.08).translate(0, 0.5, 0) }; return GEO; }

  /* 9-dic tarde: carteles de poblado (S-500 entrada: blanco con el nombre; S-510 fin: el mismo tachado en rojo), una textura por nombre */
  const PLACAS = new Map();
  function placaPueblo(k) { if (PLACAS.has(k)) return PLACAS.get(k); const fin = k.startsWith('fin:'), nom = k.slice(4), c = document.createElement('canvas'); c.width = 512; c.height = 220; const g = c.getContext('2d');
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 512, 220); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(12, 12, 488, 196); g.fillStyle = '#111'; let f = 92; g.font = 'bold ' + f + 'px Arial'; while (g.measureText(nom).width > 450 && f > 30) { f -= 4; g.font = 'bold ' + f + 'px Arial'; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nom, 256, 114); if (fin) { g.strokeStyle = '#c8101a'; g.lineWidth = 22; g.beginPath(); g.moveTo(40, 196); g.lineTo(472, 24); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshLambertMaterial({ map: t }); PLACAS.set(k, m); return m; }
  let GEO_P = null; const geoPlacaPueblo = () => GEO_P || (GEO_P = new THREE.PlaneGeometry(1.3, 0.56));
  function nombrePueblo(x, y) { let m = null, dm = 2500; try { for (const o of (window.C5.guia || [])) { if (o.t !== 'pueblo') continue; const d = Math.hypot(o.xy[0] - x, o.xy[1] - y); if (d < dm) { dm = d; m = o.n; } } } catch (e) {} return m; }

  /* una señal: poste y una o dos placas, mirando a quien llega (dirección de avance tx, ty en el plano C5) */
  function senal(G, x, y, z, tx, ty, placas) { const M = materiales(), Gg = geos(), s = new THREE.Group(); s.position.set(x, z, -y); s.rotation.y = Math.atan2(-tx, ty);
    const alto = 1.6 + placas.length * 0.75, p = new THREE.Mesh(Gg.poste, M.poste); p.scale.y = alto; s.add(p);
    placas.forEach((k, i) => { const y0 = alto - 0.38 - i * 0.78, pu = k.indexOf(':') > 0, geo = pu ? geoPlacaPueblo() : Gg.placa, a = new THREE.Mesh(geo, pu ? placaPueblo(k) : M[k]); a.position.set(0, y0, 0.05); s.add(a); const d = new THREE.Mesh(geo, M.dorso); d.position.set(0, y0, 0.045); d.rotation.y = Math.PI; s.add(d); });
    G.add(s); return s; }

  /* bionda: perfil de 0,31 m a 0,75 m de alto, siguiendo puntos [x, y, z] (z = suelo); postes cada 4 m */
  /* bionda: perfil de 0,31 m a 0,6-0,91 m de alto; postes cada 4 m. Puntos [x, y, z, nx, ny] (n = hacia fuera de la calzada).
     9-dic (Carlos: «fuera del asfalto, sin entrar en él, y haciendo la curva con el mismo redondeo, sin recortar por tramos rectos»):
     curva suave (Catmull-Rom) cada ~1,25 m y, punto a punto, si queda a menos de 0,5 m del borde real de la calzada se empuja hacia fuera */
  function bionda(G, P0) { if (P0.length < 2) return; const C5 = window.C5, M = materiales(), cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    const pts = []; for (let i = 0; i < P0.length - 1; i++) { const a = P0[Math.max(0, i - 1)], b = P0[i], c = P0[i + 1], d = P0[Math.min(P0.length - 1, i + 2)];
      for (let k = 0; k < 4; k++) { const t = k / 4, q = [0, 1, 3, 4].map(j => cr(a[j], b[j], c[j], d[j], t)); const l = Math.hypot(q[2], q[3]) || 1; pts.push([q[0], q[1], cr(a[2], b[2], c[2], d[2], t), q[2] / l, q[3] / l]); } }
    pts.push(P0[P0.length - 1].slice());
    for (const p of pts) { for (let it = 0; it < 3; it++) { let c = null; try { c = C5.carreteraCerca(p[0], p[1]); } catch (e) {} if (!c || c.d >= c.w + 0.5) break; const m = c.w + 0.55 - c.d; p[0] += p[3] * m; p[1] += p[4] * m; }
      const zs = C5.sueloVis(p[0], p[1]); if (zs != null) p[2] = Math.min(p[2] + 0.3, Math.max(p[2] - 0.6, zs)); }
    /* 11-dic (Carlos: «mira el guardarraíl»): cada punto cogía la altura del suelo por su cuenta (±0,3/0,6 m cada 1,25 m) y la bionda iba a trompicones.
       Ahora la altura se suaviza a lo largo (media de ±5 m, dos pasadas): sigue el terreno y la carretera, pero en línea continua */
    for (let pasada = 0; pasada < 2; pasada++) { const z0 = pts.map(p => p[2]); for (let i = 0; i < pts.length; i++) { let s_ = 0, n_ = 0; for (let k = Math.max(0, i - 4); k <= Math.min(pts.length - 1, i + 4); k++) { s_ += z0[k]; n_++; } pts[i][2] = s_ / n_; } }
    const pos = [], idx = []; let acc = 0, ult = -9; const postes = [];
    for (let i = 0; i < pts.length; i++) { const [x, y, z] = pts[i]; pos.push(x, z + 0.6, -y, x, z + 0.91, -y); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); acc += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); } if (acc - ult >= 4) { postes.push([x, y, z]); ult = acc; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.bionda); m.castShadow = m.receiveShadow = true; G.add(m);
    const im = new THREE.InstancedMesh(geos().postB, M.postB, postes.length), M4 = new THREE.Matrix4(); postes.forEach(([x, y, z], i) => { M4.makeScale(1, 0.95, 1).setPosition(x, z - 0.1, -y); im.setMatrixAt(i, M4); }); im.computeBoundingSphere(); G.add(im); }

  function rehacer(X, Y) { const C5 = window.C5; if (!C5 || !C5.red || !C5.sueloVis) return; const RA = C5.red().aristas, G = new THREE.Group(); G.name = 'señales y quitamiedos'; CURVAS.length = 0; let nS = 0, nB = 0, nPob = 0, nFin = 0;
    const enPue = (x, y) => { try { if (window.EN_PUENTE_RIO && EN_PUENTE_RIO(x, y, 4)) return true; /* 29-dic P176: los puentes traen su barandilla */ if (C5.enVano && C5.enVano(x, y)) return true; /* P177 */ { const c6 = C5.carreteraCerca && C5.carreteraCerca(x, y); if (c6 && c6.sup === 6 && c6.d < 9) return true; } /* 23-dic: en las calles adoquinadas del casco, sin señales */ if (C5.enPueblo && C5.enPueblo(x, y)) return true; const k = C5.claseEn ? C5.claseEn(x, y) : -1; if (k === 1 || k === 2) return true; if (window.ALTO_PISO) for (const [u, v] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (ALTO_PISO(x + u, y + v) != null) return true; return false; /* 23-dic: tampoco en suelo urbano (plaza del Azoguejo) */ } catch (e) { return false; } };
    for (let e = 0; e < RA.length; e++) { const Pp = RA[e].p; if (!Pp || Pp.length < 2) continue; let cerca = false; for (const q of Pp) if (Math.abs(q[0] - X) < R0 + 300 && Math.abs(q[1] - Y) < R0 + 300) { cerca = true; break; } if (!cerca) continue;
      /* remuestreo cada 5 m */ const S = []; { let acc = 0; S.push([Pp[0][0], Pp[0][1], Pp[0][2], Pp[0][3], 0]); let k = 1, a = Pp[0], resto = PASO; while (k < Pp.length) { const b = Pp[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d >= resto) { const u = resto / d; a = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, b[3]]; acc += resto; S.push([a[0], a[1], a[2], a[3], acc]); resto = PASO; } else { resto -= d; acc += d; a = b; k++; } } }
      const n = S.length; if (n < 10) continue; const asf = S.filter(q => q[3] !== 2 && q[3] !== 4 && q[3] !== 5).length > n * 0.6; if (!asf) continue;
      const L = S[n - 1][4], hd = S.map((q, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), dif = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
      const kap = S.map((q, i) => i < 3 || i > n - 4 ? 0 : dif(hd[i - 3], hd[i + 3]) / 30);   /* curvatura (1/m), + = gira a la izquierda */
      let w = 3.4; try { const c = C5.carreteraCerca(S[n >> 1][0], S[n >> 1][1]); if (c && c.w) w = c.w; } catch (x) {}
      /* curvas: tramos con radio < 150 m */
      const cur = []; for (let i = 0; i < n; i++) { if (Math.abs(kap[i]) < 1 / 150) continue; const sg = Math.sign(kap[i]); let j = i, km = 0; while (j + 1 < n && Math.sign(kap[j + 1]) === sg && Math.abs(kap[j + 1]) >= 1 / 150) j++; for (let q = i; q <= j; q++) km = Math.max(km, Math.abs(kap[q])); cur.push([i, j, sg, 1 / km]); i = j; }
      let revirada = 0; for (const c of cur) if (c[3] < 80) revirada++; revirada = revirada / Math.max(1, L / 1000);
      for (const [i, j, sg, R] of cur) { const v = Math.min(70, Math.floor(3.6 * Math.sqrt(A_LAT * R) / 10) * 10), mid = S[(i + j) >> 1]; if (Math.hypot(mid[0] - X, mid[1] - Y) > R0) continue;
        CURVAS.push({ arista: e, s0: S[i][4], s1: S[j][4], R: Math.round(R), v, lado: sg > 0 ? 'izquierda' : 'derecha', x: mid[0], y: mid[1] });
        /* quitamiedos por fuera de la curva (fuera = lado contrario al giro); cortado en pueblos y a menos de 25 m de los extremos de la arista (cruces) */
        if (R < 150) { let pts = []; const cerrar = () => { if (pts.length > 3) { bionda(G, pts); nB++; } pts = []; };
          for (let q = Math.max(0, i - 3); q <= Math.min(n - 1, j + 3); q++) { const [x0, y0, z0, , s] = S[q], t = hd[q], nx = Math.sin(t) * sg, ny = -Math.cos(t) * sg, x = x0 + nx * (w + 0.6), y = y0 + ny * (w + 0.6);
            if (s < 25 || s > L - 25 || enPue(x, y)) { cerrar(); continue; } const zs = C5.sueloVis(x, y); pts.push([x, y, z0 - 0.05, nx, ny]); } cerrar(); }
        /* señales: curva + velocidad aconsejada (≤ 60), 70 m antes en cada sentido, a la derecha de quien llega */
        if (v <= 60) for (const dir of [1, -1]) { const s1 = dir > 0 ? S[i][4] - 70 : S[j][4] + 70; if (s1 < 15 || s1 > L - 15) continue; const q = S[Math.round(s1 / PASO)]; if (!q) continue; const t = hd[Math.round(s1 / PASO)] + (dir < 0 ? Math.PI : 0), tx = Math.cos(t), ty = Math.sin(t);
          const x = q[0] + ty * (w + 1.1), y = q[1] - tx * (w + 1.1); if (enPue(x, y) || Math.hypot(x - X, y - Y) > R0) continue; let z = C5.sueloVis(x, y); if (z == null || Math.abs(z - q[2]) > 3) z = q[2];
          const giroIzq = (sg > 0) === (dir > 0); senal(G, x, y, z, tx, ty, ['curva' + (giroIzq ? -1 : 1), 'acon' + Math.max(20, v)]); nS++; } }
      /* terraplén: el suelo cae > 2,5 m junto a la calzada (fuera de curvas ya cubiertas) */
      for (const lado of [1, -1]) { let pts = []; const cerrar = () => { if (pts.length > 4) { bionda(G, pts); nB++; } pts = []; };
        for (let q = 0; q < n; q++) { const [x0, y0, z0, , s] = S[q]; if (Math.abs(x0 - X) > R0 || Math.abs(y0 - Y) > R0 || s < 25 || s > L - 25) { cerrar(); continue; } const t = hd[q], nx = Math.sin(t) * lado, ny = -Math.cos(t) * lado;
          const zs = C5.sueloVis(x0 + nx * (w + 3), y0 + ny * (w + 3)); const x = x0 + nx * (w + 0.6), y = y0 + ny * (w + 0.6); if (zs == null || z0 - zs < 2.5 || enPue(x, y) || Math.abs(kap[q]) >= 1 / 150) { cerrar(); continue; } pts.push([x, y, z0 - 0.05, nx, ny]); } cerrar(); }
      /* límites y genéricas, por sentido: entrada de pueblo (50) y cada ~2 km (90 / 60); ciclistas y animales cada 3-4 km */
      /* 24-dic P105 (Carlos, Puerta de Alcalá y plaza de Colón: «un cartel de entrada en Madrid, uno de salida y otro de entrada seguidos»): dentro de una ciudad, cada parque o plaza
         contaba como «fuera» y ponía salida y entrada. Ahora el cartel sólo se pone si el cambio es de verdad: 400 m seguidos fuera del pueblo antes de la entrada (o después de la salida),
         o al menos 150 m si la calle no da para más. SENALES_CARTEL_CORTO = true: como antes */
      const PUc = new Map(), puEn = i => { let v = PUc.get(i); if (v === undefined) { v = !!enPue(S[i][0], S[i][1]); PUc.set(i, v); } return v; }, fueraSeguido = (i0, sent) => { if (window.SENALES_CARTEL_CORTO) return true; let k = 0; for (k = 1; k <= 80; k++) { const i = i0 + sent * k; if (i < 0 || i >= n) break; if (puEn(i)) return false; } return k > 30; };
      for (const dir of [1, -1]) { let prevPue = null; for (let q = 3; q < n - 3; q += 2) { const qq = dir > 0 ? q : n - 1 - q, [x0, y0] = S[qq], s = S[qq][4]; if (Math.abs(x0 - X) > R0 || Math.abs(y0 - Y) > R0) { prevPue = null; continue; }
          const pu = enPue(x0, y0), t = hd[qq] + (dir < 0 ? Math.PI : 0), tx = Math.cos(t), ty = Math.sin(t), x = x0 + ty * (w + 1.1), y = y0 - tx * (w + 1.1); let placa = null;
          if (prevPue === false && pu) { if (fueraSeguido(qq, -dir)) { const nom = nombrePueblo(x0, y0); placa = nom ? ['pob:' + nom, 'lim50'] : ['lim50']; nPob++; } }
          else if (prevPue === true && !pu) { if (fueraSeguido(qq - dir, dir)) { nFin++; const nom = nombrePueblo(S[Math.max(0, Math.min(n - 1, qq - dir * 6))][0], S[Math.max(0, Math.min(n - 1, qq - dir * 6))][1]); if (nom) placa = ['fin:' + nom]; } }
          else if (!pu && Math.abs(kap[qq]) < 1 / 300) { const h = azar(e * 1.37 + dir, Math.floor(s / 100)); if (s % 2000 < 10 && h < 0.8) placa = [revirada > 2 ? 'lim60' : 'lim90']; else if (s % 3500 < 10 && h < 0.7) placa = [h < 0.4 ? 'ciclistas' : 'animales']; }
          prevPue = pu; if (!placa) continue; let z = C5.sueloVis(x, y); if (z == null || Math.abs(z - S[qq][2]) > 3) z = S[qq][2]; senal(G, x, y, z, tx, ty, placa); nS++; } } }
    if (MUN.g) { MUN.g.parent && MUN.g.parent.remove(MUN.g); MUN.g.traverse(o => { if (o.geometry && o.geometry !== GEO.poste && o.geometry !== GEO.placa && o.geometry !== GEO.postB && o.geometry !== GEO_P) o.geometry.dispose(); }); }
    MUN.g = G; v3.escena.add(G); MUN.x = X; MUN.y = Y; SENALES.estado = { senales: nS, quitamiedos: nB, curvas: CURVAS.length, entradas: nPob, salidas: nFin }; }
  setInterval(() => { try { if (window.SENALES_OFF || !window.v3 || !v3.escena || !window.Rodar || !Rodar.pos) return; const X = Rodar.pos.x, Y = Rodar.pos.y;
      /* 23-dic: se ponían antes de que llegara el mapa de usos (qué es ciudad) y ya no se rehacían: se repasan cuando llega */ const C5 = window.C5, sab = (C5 && C5.claseEn && C5.claseEn(X, Y) >= 0 ? 1 : 0) + (C5 && C5.enPueblo && C5.enPueblo(X, Y) ? 2 : 0) + (window.ALTO_PISO ? 4 : 0);
      if (MUN.x == null || Math.hypot(X - MUN.x, Y - MUN.y) > REHACER || (sab > (MUN.sab || 0))) { MUN.sab = sab; rehacer(X, Y); } } catch (e) { SENALES.error = String(e).slice(0, 200); } }, 1500);
  return { estado: null, error: null, curvaEn: (x, y) => { let m = null, dm = 1e9; for (const c of CURVAS) { const d = Math.hypot(c.x - x, c.y - y); if (d < dm) { dm = d; m = c; } } return m; } };
})();
