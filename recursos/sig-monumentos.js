/* 21-dic-2026 (Carlos: «el palacio episcopal parece no estar vestido» · fotos y láminas de Gemini del Palacio Episcopal y de las Ursulinas de Sigüenza).
   Dos monumentos hechos a mano sobre su planta del Catastro (pieza 134_116): el motor deja de dibujar esos dos edificios (SIGMON.tapa) y pone estos (SIGMON.lista).
   Medidas en metros sobre la planta del Catastro; claustro, linterna, nave y tapia de las Ursulinas, de la foto aérea encajada sobre ella.
   Palacio: las alturas y la posición de las dos puertas salen de las fotos del 18-dic; los patios, de su foto aérea del 22-dic.
   Textura: recursos/monumentos-sig/hoja-siguenza.png (celdas en HOJA) y recursos/tejados/arabe-vieja.jpg. Se apaga con window.SIGMON_OFF = true antes de cargar. */
window.SIGMON = (function () {
  const HOJA = {"jI": [4, 4, 450, 671], "uI": [462, 4, 446, 660], "ppor": [916, 4, 329, 558], "orP": [1253, 4, 296, 246], "orL": [1557, 4, 223, 223], "orR": [1788, 4, 223, 223], "orB": [4, 683, 223, 223], "paV": [235, 683, 217, 217], "paB": [460, 683, 217, 217], "paJ": [685, 683, 217, 217], "paL": [910, 683, 190, 217], "paS": [1108, 683, 217, 217], "uM": [1333, 683, 192, 193], "uE": [1533, 683, 66, 193], "uV": [1607, 683, 193, 192], "uK": [1808, 683, 193, 192], "uP": [4, 914, 192, 192], "uH": [204, 914, 193, 192], "uL": [405, 914, 193, 191], "uT": [606, 914, 193, 191], "uEsp": [807, 914, 199, 189], "uJ": [1014, 914, 241, 180], "uJp": [1263, 914, 52, 180], "pbL": [1323, 914, 217, 170], "pbR": [1548, 914, 217, 170], "pbC": [1773, 914, 217, 170], "pat": [4, 1114, 128, 128], "ces": [140, 1114, 128, 128], "uJg": [276, 1114, 192, 103], "uB": [476, 1114, 108, 80], "pC": [592, 1114, 217, 27], "uC": [817, 1114, 319, 17]}, TW = 2048, TH = 1536;
  const SITIOS = [{ id: 'palacioSig', c: [134350.8, 116185.1], x: 134355, y: 116195, r: 95 }, { id: 'ursulinasSig', c: [134805.3, 116635.1], x: 134806, y: 116625, r: 75 }];
  let MATH = null, MATT = null;
  function mats() { if (MATH) return; const TL = new THREE.TextureLoader(), a = TL.load('recursos/monumentos-sig/hoja-siguenza.png?v=4'); a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8;
    MATH = new THREE.MeshLambertMaterial({ map: a, alphaTest: 0.5, side: THREE.DoubleSide });
    const t = TL.load('recursos/tejados/arabe-vieja.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; MATT = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); }
  /* taller: origen A, eje e (u) y eje n (v) en el plano del motor (x este, y norte); la malla va relativa al sitio S */
  function taller(S, A, e, n) {
    const H = { p: [], u: [] }, T = { p: [], u: [] };
    const W = (u, v, z) => [A[0] + e[0] * u + n[0] * v - S.x, z, -(A[1] + e[1] * u + n[1] * v - S.y)];
    const mundo = (u, v) => [A[0] + e[0] * u + n[0] * v, A[1] + e[1] * u + n[1] * v];
    const tri = (M, a, b, c, ua, ub, uc) => { M.p.push(...a, ...b, ...c); M.u.push(...ua, ...ub, ...uc); };
    const uvc = (k, s, t) => { const c = HOJA[k]; return [(c[0] + 0.5 + s * (c[2] - 1)) / TW, 1 - (c[1] + 0.5 + (1 - t) * (c[3] - 1)) / TH]; };
    /* cuadro vertical visto desde fuera: a = izquierda, b = derecha; s0..s1 y t0..t1, trozo de la celda */
    const cuadro = (a, b, z0, z1, k, s0 = 0, s1 = 1, t0 = 0, t1 = 1) => { const p = W(a[0], a[1], z0), q = W(b[0], b[1], z0), r = W(b[0], b[1], z1), o = W(a[0], a[1], z1);
      tri(H, p, q, r, uvc(k, s0, t0), uvc(k, s1, t0), uvc(k, s1, t1)); tri(H, p, r, o, uvc(k, s0, t0), uvc(k, s1, t1), uvc(k, s0, t1)); };
    const plano = (q, z, k) => { const P = q.map(([u, v]) => W(u, v, z)); tri(H, P[0], P[1], P[2], uvc(k, 0, 0), uvc(k, 1, 0), uvc(k, 1, 1)); tri(H, P[0], P[2], P[3], uvc(k, 0, 0), uvc(k, 1, 1), uvc(k, 0, 1)); };
    /* izquierda y derecha vistas desde fuera (fu, fv = hacia fuera en u, v) */
    const orden = (a, b, fu, fv) => { const ox = e[0] * fu + n[0] * fv, oy = e[1] * fu + n[1] * fv, dx = e[0] * (b[0] - a[0]) + n[0] * (b[1] - a[1]), dy = e[1] * (b[0] - a[0]) + n[1] * (b[1] - a[1]); return dx * oy - dy * ox < 0 ? [a, b] : [b, a]; };   /* derecha × arriba = fuera */
    /* pared por plantas: PL = [{ h, k: (i, n, a, b) => celda }], de zS hacia arriba; por debajo, hasta zB, material liso (kL) en bandas de 4 m */
    const pared = (a0, b0, fu, fv, zB, zS, PL, vano, kL, cor) => { const [a, b] = orden(a0, b0, fu, fv), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) return; const n = Math.max(1, Math.round(L / vano)), en = i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], fr = Math.min(1, L / n / vano), ch = L / n < vano * 0.6;
      for (let i = 0; i < n; i++) { const p = en(i), q = en(i + 1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let z = zS; const inv = (i * 7 + Math.round(a[0] * 3)) % 2;
        for (let z2 = zS; z2 > zB + 0.01; z2 -= 4) { const h = Math.min(4, z2 - zB); cuadro(p, q, z2 - h, z2, kL, inv ? fr : 0, inv ? 0 : fr, 1 - h / 4, 1); }
        PL.forEach((pl, j) => { let k = ch ? pl.l || kL : pl.k(i, n, m, L); const liso = k === (pl.l || kL), s0 = liso ? (inv ? fr : 0) : 0, s1 = liso ? (inv ? 0 : fr) : 1; cuadro(p, q, z, z + pl.h, k, s0, s1); z += pl.h; }); }
      if (cor) { const zt = zS + PL.reduce((s, p) => s + p.h, 0), d = 0.22, A1 = [a[0] + fu * d, a[1] + fv * d], B1 = [b[0] + fu * d, b[1] + fv * d], m = Math.max(1, Math.round(L / 6)); for (let i = 0; i < m; i++) { const p = [A1[0] + (B1[0] - A1[0]) * i / m, A1[1] + (B1[1] - A1[1]) * i / m], q = [A1[0] + (B1[0] - A1[0]) * (i + 1) / m, A1[1] + (B1[1] - A1[1]) * (i + 1) / m]; cuadro(p, q, zt - 0.5, zt + 0.02, cor); } } };
    const tj = (...P) => { const Q = P.map(p => W(p[0], p[1], p[2])), a = Q[0], b = Q[1], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L;   /* faldón: el primer lado es el alero (horizontal) */
      const uv = q => { const s = (q[0] - a[0]) * dx + (q[2] - a[2]) * dz, w = Math.hypot(q[0] - a[0] - dx * s, q[2] - a[2] - dz * s, q[1] - a[1]); return [s / 2.2, w / 2.2]; };
      for (let i = 1; i + 1 < Q.length; i++) tri(T, Q[0], Q[i], Q[i + 1], uv(Q[0]), uv(Q[i]), uv(Q[i + 1])); };
    /* tejado a cuatro aguas (o a dos: hu = [falso, falso]) de un rectángulo; devuelve la cumbrera */
    const tejado = (u0, v0, u1, v1, z, pte = 0.42, hu = [1, 1], vu = 0.5) => { const zA = z - vu * pte; const U0 = u0 - vu, U1 = u1 + vu, V0 = v0 - vu, V1 = v1 + vu, au = U1 - U0, av = V1 - V0, d = Math.min(au, av) / 2, zC = zA + d * pte;
      if (au >= av) { const m = (V0 + V1) / 2, a = U0 + (hu[0] ? d : 0), b = U1 - (hu[1] ? d : 0); tj([U0, V0, zA], [U1, V0, zA], [b, m, zC], [a, m, zC]); tj([U1, V1, zA], [U0, V1, zA], [a, m, zC], [b, m, zC]);
        if (hu[0]) tj([U0, V1, zA], [U0, V0, zA], [a, m, zC]); if (hu[1]) tj([U1, V0, zA], [U1, V1, zA], [b, m, zC]); }
      else { const m = (U0 + U1) / 2, a = V0 + (hu[0] ? d : 0), b = V1 - (hu[1] ? d : 0); tj([U1, V0, zA], [U1, V1, zA], [m, b, zC], [m, a, zC]); tj([U0, V1, zA], [U0, V0, zA], [m, a, zC], [m, b, zC]);
        if (hu[0]) tj([U0, V0, zA], [U1, V0, zA], [m, a, zC]); if (hu[1]) tj([U1, V1, zA], [U0, V1, zA], [m, b, zC]); }
      return zC; };
    /* tejado de cuadrilátero cualquiera (alas torcidas): cumbrera entre los medios de los lados 1-2 y 3-0 */
    const tejado4 = (Q, z, pte = 0.42) => { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = Math.min(Math.hypot(Q[1][0] - Q[2][0], Q[1][1] - Q[2][1]), Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1])) / 2, zC = z + w * pte, a = [...m(Q[3], Q[0]), zC], b = [...m(Q[1], Q[2]), zC], q = Q.map(p => [...p, z]);
      tj(q[0], q[1], b, a); tj(q[2], q[3], a, b); tri(H, W(...q[1]), W(...q[2]), W(...b), uvc('uL', 0, 0), uvc('uL', 1, 0), uvc('uL', .5, .3)); tri(H, W(...q[3]), W(...q[0]), W(...a), uvc('uL', 0, 0), uvc('uL', 1, 0), uvc('uL', .5, .3)); };
    /* anillo alrededor de un patio: faldones hacia fuera y hacia dentro */
    const anillo = (O, I, z, pte = 0.42, vu = 0.5) => { const zA = z - vu * pte, o = [[O[0] - vu, O[1] - vu], [O[2] + vu, O[1] - vu], [O[2] + vu, O[3] + vu], [O[0] - vu, O[3] + vu]], i = [[I[0] + vu, I[1] + vu], [I[2] - vu, I[1] + vu], [I[2] - vu, I[3] - vu], [I[0] + vu, I[3] - vu]];
      const dm = Math.min(I[0] - O[0], I[1] - O[1], O[2] - I[2], O[3] - I[3]) / 2, r = o.map((p, k) => [(p[0] + i[k][0]) / 2, (p[1] + i[k][1]) / 2]), zC = zA + dm * pte;
      for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; tj([...o[k], zA], [...o[l], zA], [...r[l], zC], [...r[k], zC]); tj([...i[l], zA], [...i[k], zA], [...r[k], zC], [...r[l], zC]); } return zC; };
    /* rectángulo entero: lados que se dibujan (s: 'v0 v1 u0 u1') */
    const cuerpo = (u0, v0, u1, v1, lados, zB, zS, PL, vano, kL, cor) => { const L = lados.split(' '); if (L.includes('v0')) pared([u0, v0], [u1, v0], 0, -1, zB, zS, PL, vano, kL, cor); if (L.includes('v1')) pared([u0, v1], [u1, v1], 0, 1, zB, zS, PL, vano, kL, cor);
      if (L.includes('u0')) pared([u0, v0], [u0, v1], -1, 0, zB, zS, PL, vano, kL, cor); if (L.includes('u1')) pared([u1, v0], [u1, v1], 1, 0, zB, zS, PL, vano, kL, cor); };
    const patio = (I, zB, zS, PL, vano, kL, cor, suelo, kS) => { pared([I[0], I[1]], [I[2], I[1]], 0, 1, zB, zS, PL, vano, kL, cor); pared([I[0], I[3]], [I[2], I[3]], 0, -1, zB, zS, PL, vano, kL, cor); pared([I[0], I[1]], [I[0], I[3]], 1, 0, zB, zS, PL, vano, kL, cor); pared([I[2], I[1]], [I[2], I[3]], -1, 0, zB, zS, PL, vano, kL, cor);
      const nx = Math.ceil((I[2] - I[0]) / 5), ny = Math.ceil((I[3] - I[1]) / 5); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = I[0] + (I[2] - I[0]) * i / nx, b = I[0] + (I[2] - I[0]) * (i + 1) / nx, c = I[1] + (I[3] - I[1]) * j / ny, d = I[1] + (I[3] - I[1]) * (j + 1) / ny; plano([[a, c], [b, c], [b, d], [a, d]], suelo, kS || 'pat'); } };
    /* cadena de sillares en una esquina: dos tiras de 0,75 m */
    const cadena = (u, v, su, sv, zB, zT) => { const d = 0.03, w = 0.75; for (let z = zB; z < zT - 0.01; z += 3) { const h = Math.min(3, zT - z); let [a, b] = orden([u + su * d, v + sv * d], [u + su * d - su * w, v + sv * d], 0, sv); cuadro(a, b, z, z + h, 'uE', 0, 1, 0, h / 3); [a, b] = orden([u + su * d, v + sv * d], [u + su * d, v + sv * d - sv * w], su, 0); cuadro(a, b, z, z + h, 'uE', 0, 1, 0, h / 3); } };
    /* caja (peldaños, pilares) */
    const caja = (u0, v0, u1, v1, z0, z1, k) => { for (const [a, b, fu, fv] of [[[u0, v0], [u1, v0], 0, -1], [[u0, v1], [u1, v1], 0, 1], [[u0, v0], [u0, v1], -1, 0], [[u1, v0], [u1, v1], 1, 0]]) { const [p, q] = orden(a, b, fu, fv); cuadro(p, q, z0, z1, k, 0, Math.min(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 4), 0, Math.min(1, (z1 - z0) / 4)); } plano([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], z1, 'pat'); };
    const fin = () => { mats(); const G = new THREE.Group(), mk = (M, mat) => { if (!M.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(M.u, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; G.add(m); }; mk(H, MATH); mk(T, MATT); G.userData.tri = (H.p.length + T.p.length) / 9; return G; };
    return { W, mundo, cuadro, orden, pared, tejado, tejado4, anillo, cuerpo, patio, cadena, caja, plano, tj, tri, H, T, uvc, fin }; }

  function palacio(S, suelo) { const Q = taller(S, [134294.5, 116194.1], [0.8623, 0.5064], [0.5064, -0.8623]);
    const zg = (u, v) => { const [x, y] = Q.mundo(u, v), z = suelo(x, y); return z == null ? null : z; }, frente = u => { const z = zg(u, -1.5); return z == null ? 986 : z; };
    const PU = 47, PD = 115.7, zS = Math.max(985.9, frente(PU) + 0.6), zB = 980.5;
    /* cuerpo largo: sillería rosada, planta noble de ventanas altas y planta alta de ventanas pequeñas; bajante cada cuatro vanos */
    const vent = (k, l) => (i, n, m) => (i % 5 === 4 ? 'paJ' : k), bajo = afuera => (i, n, m) => { if (i % 5 === 4) return 'pbL'; const z = afuera ? frente(m[0]) : null; return z != null && z > zS + 0.9 ? 'pbL' : 'pbR'; };
    const R3 = f => [{ h: 4.1, k: bajo(f), l: 'pbL' }, { h: 4.2, k: vent('paV'), l: 'paL' }, { h: 3.2, k: vent('paS'), l: 'paL' }], hR = 11.5, zT = zS + hR, VA = 4.1;
    /* la portada ocupa el centro: se parte la fachada en dos */
    const aP = 7.2; Q.pared([14.8, 0], [PU - aP / 2, 0], 0, -1, zB, zS, R3(true), VA, 'pbL', 'pC'); Q.pared([PU + aP / 2, 0], [94, 0], 0, -1, zB, zS, R3(true), VA, 'pbL', 'pC');
    { const d = 0.35, [a, b] = Q.orden([PU - aP / 2, -d], [PU + aP / 2, -d], 0, -1); Q.cuadro(a, b, zS - 0.02, zT + 0.35, 'ppor'); Q.cuadro(a, b, zB, zS, 'pbL', 0, 1, 0, 1);
      for (const s of [-1, 1]) { const u = PU + s * aP / 2, [p, q] = Q.orden([u, -d], [u, 0.2], s, 0); Q.cuadro(p, q, zB, zT + 0.35, 'orL', 0, 0.1); } Q.plano([[PU - aP / 2, -d], [PU + aP / 2, -d], [PU + aP / 2, 0.4], [PU - aP / 2, 0.4]], zT + 0.35, 'pat'); }
    const escalera = (u, w, z1, k) => { const z0 = frente(u), n = Math.max(0, Math.min(14, Math.round((z1 - z0) / 0.17))); for (let i = 0; i < n; i++) Q.caja(u - w / 2 - i * 0.12, -0.35 - 0.9 - i * 0.32, u + w / 2 + i * 0.12, -0.3, z0 - 0.6, z1 - i * (z1 - z0) / n, k); };
    escalera(PU, 4.2, zS, 'orL');
    /* 22-dic (Carlos, foto de la calle): la iglesia de los Jerónimos, en la esquina suroeste: fachada a la calle, más alta que el edificio largo, y su nave detrás (fondo, a ojo) */
    { const u0 = -0.3, u1 = 14.8, d = 0.7, zf = zS - 0.3, H = 23.4, zN = zf + H * 0.545, SI = [{ h: (zN - zf) / 3, l: 'orL', k: () => 'orL' }, { h: (zN - zf) / 3, l: 'orL', k: () => 'orL' }, { h: (zN - zf) / 3, l: 'orL', k: i => i % 2 ? 'orR' : 'orL' }];
      const [a, b] = Q.orden([u0, -d], [u1, -d], 0, -1); Q.cuadro(a, b, zf, zf + H, 'jI'); for (let z = zf; z > zB + 0.01; z -= 4) { const h = Math.min(4, z - zB); for (let i = 0; i < 3; i++) { const e = s => [a[0] + (b[0] - a[0]) * (0.04 + 0.92 * s / 3), -d + 0.05]; Q.cuadro(e(i), e(i + 1), z - h, z, 'orL', 0, 1, 1 - h / 4, 1); } }
      Q.cuerpo(0.3, -0.5, 14.3, 30, 'u0 u1 v1', zB, zf, SI, 4.6, 'orL', 'uC'); Q.tejado(0.3, 0.2, 14.3, 30, zN, 0.42, [0, 1]);
      { const [p, q] = Q.orden([0.3, -0.45], [14.3, -0.45], 0, 1); Q.cuadro(p, q, zf, zN + 0.6, 'orL'); } escalera((u0 + u1) / 2, 4.6, zf, 'orL'); }
    Q.pared([51, 12.3], [67.7, 12.3], 0, 1, zB, zS, R3(), VA, 'pbL', 'pC'); Q.pared([79, 12.3], [94, 12.3], 0, 1, zB, zS, R3(), VA, 'pbL', 'pC');
    Q.tejado(0, 0, 93.5, 12.3, zT, 0.4, [1, 0]);
    /* manzana del suroeste, con patio */
    /* 22-dic: patios medidos en la foto aérea de Carlos (dos claustros en los Jerónimos y uno en el palacio) */ const I1 = [21, 14, 36.5, 28.7], I2 = [20.4, 41.7, 40, 57]; Q.pared([51, 12.3], [51, 71.2], 1, 0, zB, zS, R3(), VA, 'pbL', 'pC'); Q.pared([6.4, 71.2], [51, 71.2], 0, 1, zB, zS, R3(), VA, 'pbL', 'pC'); Q.pared([6.4, 12.3], [6.4, 71.2], -1, 0, zB, zS, R3(), VA, 'pbL', 'pC');
    Q.patio(I1, zB, zS, R3(), VA, 'pbL', 'pC', zS - 0.1, 'ces'); Q.patio(I2, zB, zS, R3(), VA, 'pbL', 'pC', zS - 0.1, 'pat'); Q.anillo([6.4, 0, 51, 41.7], I1, zT - 0.15, 0.4); Q.anillo([6.4, 28.7, 51, 71.2], I2, zT - 0.3, 0.4);
    /* ala del medio */
    Q.pared([67.7, 12.3], [67.7, 44.6], -1, 0, zB, zS, R3(), VA, 'pbL', 'pC'); Q.pared([79, 12.3], [79, 44.6], 1, 0, zB, zS, R3(), VA, 'pbL', 'pC'); Q.pared([67.7, 44.6], [79, 44.6], 0, 1, zB, zS, R3(), VA, 'pbL', 'pC'); Q.tejado(67.7, 6, 79, 44.6, zT, 0.4, [0, 1]);
    /* cuerpos bajos del oeste */
    const R1 = [{ h: 3.6, k: i => i % 2 ? 'pbL' : 'pbR', l: 'pbL' }], R2 = [R1[0], { h: 3.6, k: i => i % 5 === 4 ? 'paL' : 'paV', l: 'paL' }];
    Q.cuerpo(-4.2, 14.7, 6.4, 50.3, 'v0 v1 u0', zB, zS, R2, VA, 'pbL', 'pC'); Q.tejado(-4.2, 14.7, 8, 50.3, zS + 7.2, 0.35, [1, 1]);
    for (const P of [[[-15.1, 13.9], [-16.9, 26.8], [-10.9, 26.8], [-9.6, 14.4]], [[-17.4, 26.8], [-17, 50.4], [-4.2, 50.3], [-4.2, 26.8]], [[-16.8, 50.4], [-10.4, 73.6], [-3.8, 73.5], [-8.8, 50.4]]]) { let cu = 0, cv = 0; for (const p of P) { cu += p[0] / 4; cv += p[1] / 4; }
      for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let fu = (b[1] - a[1]) / L, fv = -(b[0] - a[0]) / L; if (((a[0] + b[0]) / 2 - cu) * fu + ((a[1] + b[1]) / 2 - cv) * fv < 0) { fu = -fu; fv = -fv; } Q.pared(a, b, fu, fv, zB, zS - 0.5, R1, VA, 'pbL', null); } Q.tejado4(P, zS + 3.1, 0.35); }
    /* el palacio de sillería dorada del noreste: dos plantas, rejas abajo, balcones arriba y puerta en el centro (cinco vanos) */
    const zD = Math.max(989.2, frente(PD) + 0.7), oB = (i, n) => n === 5 && i === 2 ? 'orP' : 'orR', oA = () => 'orB', RD = p => [{ h: 5.2, k: p ? oB : i => i % 3 === 2 ? 'orL' : 'orR', l: 'orL' }, { h: 5.2, k: p ? oA : i => i % 3 === 2 ? 'orL' : 'orB', l: 'orL' }], zDT = zD + 10.4;
    { /* cinco vanos con paño liso entre ellos */ const L0 = 94, w = 5.0, sep = (43.6 - 5 * w) / 5; let u = L0; for (let i = 0; i < 5; i++) { Q.pared([u, 0], [u + sep / 2, 0], 0, -1, zB, zD, [{ h: 5.2, k: () => 'orL' }, { h: 5.2, k: () => 'orL' }], sep / 2, 'orL'); u += sep / 2; const [a, b] = Q.orden([u, 0], [u + w, 0], 0, -1); for (let z = zD; z > zB; z -= 4) Q.cuadro(a, b, z - 4, z, 'orL'); Q.cuadro(a, b, zD, zD + 5.2, i === 2 ? 'orP' : 'orR'); Q.cuadro(a, b, zD + 5.2, zDT, 'orB'); u += w; Q.pared([u, 0], [u + sep / 2, 0], 0, -1, zB, zD, [{ h: 5.2, k: () => 'orL' }, { h: 5.2, k: () => 'orL' }], sep / 2, 'orL'); u += sep / 2; }
      const [a, b] = Q.orden([L0, -0.22], [137.6, -0.22], 0, -1); for (let i = 0; i < 7; i++) { const p = [a[0] + (b[0] - a[0]) * i / 7, -0.22], q = [a[0] + (b[0] - a[0]) * (i + 1) / 7, -0.22]; Q.cuadro(p, q, zDT - 0.5, zDT + 0.02, 'uC'); } }
    escalera(94 + 43.6 / 2, 3.6, zD, 'orL');
    Q.pared([137.6, 0], [137.6, 43.7], 1, 0, zB, zD, RD(), 4.9, 'orL', 'uC'); Q.pared([94, 0], [94, 43.7], -1, 0, zB, zD, RD(), 4.9, 'orL', 'uC'); Q.pared([94, 43.7], [137.6, 43.7], 0, 1, zB, zD, RD(), 4.9, 'orL', 'uC');
    const ID = [102.4, 13.5, 119.7, 27.8]; Q.patio(ID, zB, zD, RD(), 4.9, 'orL', 'uC', zD - 0.1, 'ces'); Q.anillo([94, 0, 137.6, 43.7], ID, zDT, 0.4);
    Q.cuerpo(103.7, 43.7, 131.2, 47.4, 'v1 u0 u1', zB, zD, [{ h: 3.6, k: i => i % 2 ? 'orL' : 'orR', l: 'orL' }], 4.6, 'orL', null); Q.tj([103.2, 47.9, zD + 3.5], [131.7, 47.9, zD + 3.5], [131.7, 43.7, zD + 4.9], [103.2, 43.7, zD + 4.9]);
    return Q.fin(); }

  function ursulinas(S, suelo) { const Q = taller(S, [134780.5, 116599.4], [0.9284, 0.3717], [-0.3717, 0.9284]);
    const zg = (u, v, alt) => { const [x, y] = Q.mundo(u, v), z = suelo(x, y); return z == null ? alt : z; }, z0 = 993.95, zB = 989.5, L = 'uL';
    const az = (i, a, b) => ((i * 13 + a * 5) % b), PB = (s, pu) => ({ h: 3.2, l: L, k: (i, n) => i === pu ? 'uP' : az(i, s, 4) === 1 ? L : 'uK' }), PV = s => ({ h: 3.1, l: L, k: i => az(i, s, 5) === 3 ? L : 'uV' }), PH = s => ({ h: 3.1, l: L, k: i => az(i, s, 3) === 0 ? 'uK' : 'uV' }), P3 = (s, pu) => [PB(s, pu == null ? -1 : pu), PV(s + 1), PH(s + 2)], P2 = (s, pu) => P3(s, pu).slice(0, 2), P1 = (s, pu) => [PB(s, pu == null ? -1 : pu)], VA = 3.9, h3 = 9.4, h2 = 6.3;
    /* convento: cuerpo del suroeste (el de la derecha de la iglesia), claustro y alas */
    Q.pared([-5, 0], [-5, 16.5], -1, 0, zB, z0, P3(1), VA, L, 'uC'); Q.pared([-5, 16.5], [16.4, 16.5], 0, 1, zB, z0, P3(2), VA, L, 'uC'); Q.pared([0, 0], [16.4, 0], 0, -1, zB, z0, P3(3), VA, L, 'uC'); Q.pared([-5, 0], [0, 0], 0, -1, zB, z0, P3(4), VA, L, 'uC'); Q.pared([16.4, 16.5], [16.4, 27.9], -1, 0, zB, z0, P3(5, 0), VA, L, 'uC');
    Q.cadena(-5, 16.5, -1, 1, zB, z0 + h3); Q.cadena(-5, 0, -1, -1, z0 + h2, z0 + h3); Q.tejado(-5, 0, 22, 16.5, z0 + h3, 0.42, [1, 0]);
    const O = [16.4, 0, 50, 27.9], I = [27.8, 9.6, 37.8, 19.8]; Q.pared([16.4, 0], [60.3, 0], 0, -1, zB, z0, P3(6), VA, L, 'uC'); Q.patio(I, zB, z0, P3(7), 3.4, L, 'uC', zg(-8, 8, 993.8) + 0.05); Q.anillo(O, I, z0 + h3, 0.42);
    Q.pared([50, 0], [50, 27.9], 1, 0, zB, z0, P3(8), VA, L, 'uC'); Q.pared([16.4, 27.9], [50, 27.9], 0, 1, zB, z0, P3(9), VA, L, 'uC');
    /* ala del este */
    Q.cuerpo(60.3, 0, 69.4, 62.4, 'u1 v1 v0 u0', zB, z0, P3(10), VA, L, 'uC'); Q.cadena(69.4, 62.4, 1, 1, zB, z0 + h3); Q.cadena(60.3, 62.4, -1, 1, zB, z0 + h3); Q.tejado(60.3, 0, 69.4, 62.4, z0 + h3, 0.42);
    Q.tejado(49, 0, 62, 13, z0 + h3, 0.42, [0, 0]); Q.pared([50, 13], [60.3, 13], 0, 1, zB, z0, P3(11), VA, L, 'uC'); Q.pared([50, 20], [60.3, 20], 0, -1, zB, z0, P2(12), VA, L, 'uC'); Q.tejado(49, 20, 62, 40, z0 + h2, 0.36, [0, 0]);
    /* ala delgada del oeste hasta la calle, y la del sureste */
    Q.cuerpo(-4.8, -26.4, 0, 0, 'u0 u1 v0', zB, z0, P2(13), VA, L, 'uC'); Q.cadena(-4.8, -26.4, -1, -1, zB, z0 + h2); Q.cadena(0, -26.4, 1, -1, zB, z0 + h2); Q.tejado(-4.8, -26.4, 0, 3, z0 + h2, 0.42, [1, 0]);
    Q.cuerpo(58.7, -25.9, 64.4, 0, 'u0 u1 v0', zB, z0, P1(14), VA, L, 'uC'); Q.tejado(58.7, -25.9, 64.4, 3, z0 + 3.2, 0.42, [1, 0]); Q.cuerpo(64.4, -12.1, 68.5, 2.6, 'u1 v0 v1', zB, z0, P1(15), VA, L, 'uC'); Q.tejado(63.6, -12.1, 68.5, 2.6, z0 + 3.2, 0.42);
    /* huerta: tapia de la calle Ramón y Cajal, con su casita */
    { const n = 15; for (let i = 0; i < n; i++) { const u0 = 58.7 * i / n, u1 = 58.7 * (i + 1) / n, v = u => -26.2 + 0.4 * u / 58.7, z = Math.max(zg((u0 + u1) / 2, -27.4, 993.6), 993.2), zt = z + 3.7; let [a, b] = Q.orden([u0, v(u0) - 0.25], [u1, v(u1) - 0.25], 0, -1); Q.cuadro(a, b, zt - 3.9, zt, 'uT'); Q.cuadro(a, b, zB, zt - 3.9, 'uL'); [a, b] = Q.orden([u0, v(u0) + 0.25], [u1, v(u1) + 0.25], 0, 1); Q.cuadro(a, b, zt - 3.9, zt, 'uT'); Q.tj([u0, v(u0) - 0.5, zt - 0.1], [u1, v(u1) - 0.5, zt - 0.1], [u1, v(u1), zt + 0.2], [u0, v(u0), zt + 0.2]); Q.tj([u1, v(u1) + 0.5, zt - 0.1], [u0, v(u0) + 0.5, zt - 0.1], [u0, v(u0), zt + 0.2], [u1, v(u1), zt + 0.2]); }
      Q.cuerpo(26, -25.7, 40, -20.6, 'u0 u1 v0 v1', zB, z0, P1(16), VA, L, 'uC'); Q.tejado(26, -25.7, 40, -20.6, z0 + 3.2, 0.42); }
    /* cuerpos del norte: sacristía con puerta de arco, cuerpo alto y enlace */
    Q.cuerpo(17.2, 40.5, 30.6, 46.8, 'u0 v1', zB, z0, [{ h: 3.3, l: L, k: (i, n) => 'uH' }, { h: 1.6, l: L, k: () => L }], VA, L, 'uC'); { const [a, b] = Q.orden([17.17, 42.9], [17.17, 46.3], -1, 0); Q.cuadro(a, b, z0 - 0.15, z0 + 3.4, 'uP'); } Q.cadena(17.2, 46.8, -1, 1, zB, z0 + 4.9); Q.tj([31, 47.3, z0 + 4.7], [16.7, 47.3, z0 + 4.7], [16.7, 40.5, z0 + 7.4], [31, 40.5, z0 + 7.4]);
    Q.cuerpo(30.6, 40.5, 35, 51, 'u0 v1', zB, z0, P2(17, 0), VA, L, 'uC'); Q.tejado(30.6, 38, 36.5, 51, z0 + h2, 0.42, [0, 1]); Q.cadena(30.6, 51, -1, 1, zB, z0 + h2);
    Q.cuerpo(35, 40.5, 46.6, 54.9, 'u0 u1 v1', zB, z0, P2(18), VA, L, 'uC'); Q.tejado(35, 38, 46.6, 54.9, z0 + h2 + 0.4, 0.42, [0, 1]); Q.cadena(35, 54.9, -1, 1, zB, z0 + h2); Q.cadena(46.6, 54.9, 1, 1, zB, z0 + h2);
    Q.pared([46.6, 48.2], [52, 48.2], 0, 1, zB, z0, P2(19), VA, L, 'uC'); Q.pared([52, 48.2], [52, 51.3], -1, 0, zB, z0, P2(20), VA, L, 'uC'); Q.pared([52, 51.3], [60.3, 51.3], 0, 1, zB, z0, P2(21), VA, L, 'uC'); Q.tejado(46, 38, 62, 51.3, z0 + h2, 0.36, [0, 0]);
    { /* espadaña */ const u = 32.8, w = 3.4, z = z0 + h2 + 0.6; for (const f of [1, -1]) { const [a, b] = Q.orden([u - w / 2, 46 + f * 0.2], [u + w / 2, 46 + f * 0.2], 0, f); Q.cuadro(a, b, z, z + 3.3, 'uEsp'); } }
    /* iglesia: nave de sillería, crucero y linterna octogonal de ladrillo */
    const zN = z0 + 11.6, SI = [{ h: 3.9, k: () => 'orL' }, { h: 3.9, k: () => 'orL' }, { h: 3.8, k: i => i % 3 === 1 ? 'uS' : 'orL' }].map(p => ({ h: p.h, l: 'orL', k: i => { const k = p.k(i); return k === 'uS' ? 'orR' : k; } }));
    Q.cuerpo(16.2, 27.9, 42, 40.8, 'v0 v1 u0', zB, z0, SI, 4.2, 'orL', 'uC'); Q.tejado(15.6, 27.9, 44, 40.8, zN, 0.42, [1, 0]); Q.cuerpo(41, 26.4, 53.4, 42.2, 'u0 u1 v0 v1', zB, z0, SI, 4.2, 'orL', 'uC'); const zX = Q.tejado(41, 26.4, 53.4, 42.2, zN + 0.3, 0.42);
    { const cu = 47.2, cv = 34.3, r = 4.3, R = 4.9, za = zN + 0.8, zb = zN + 4.6, P = k => { const t = (k + 0.5) * Math.PI / 4; return [Math.cos(t), Math.sin(t)]; }; for (let k = 0; k < 8; k++) { const p = P(k), q = P(k + 1), m = [p[0] + q[0], p[1] + q[1]], l = Math.hypot(...m), [a, b] = Q.orden([cu + p[0] * r, cv + p[1] * r], [cu + q[0] * r, cv + q[1] * r], m[0] / l, m[1] / l); for (let j = 0; j < 2; j++) Q.cuadro(a, b, za + j * 1.9, za + (j + 1) * 1.9, 'uB'); if (k % 2) { const c = [(a[0] + b[0]) / 2 + m[0] / l * 0.03, (a[1] + b[1]) / 2 + m[1] / l * 0.03], d = [(b[0] - a[0]) * 0.2, (b[1] - a[1]) * 0.2]; Q.cuadro([c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], za + 1.5, za + 3.3, 'uV', 0.35, 0.65, 0.33, 0.68); }
        Q.tj([cu + p[0] * R, cv + p[1] * R, zb - 0.1], [cu + q[0] * R, cv + q[1] * R, zb - 0.1], [cu, cv, zb + 2.6]); } Q.caja(cu - 0.45, cv - 0.45, cu + 0.45, cv + 0.45, zb + 2.2, zb + 3.6, 'uB'); }
    /* fachada curva: la planta del Catastro, con la imagen repartida mitad por la cuerda y mitad por el arco */
    { const F = [[16.4, 26.5], [14.4, 27.2], [12.6, 28.5], [11.2, 30.3], [10.4, 32.4], [10.1, 34.6], [10.5, 36.8], [11.6, 38.9], [13.1, 40.5], [15.1, 41.7], [17.3, 42.2]], D = []; for (let i = 0; i + 1 < F.length; i++) for (let j = 0; j < 3; j++) { const c = k => F[Math.max(0, Math.min(F.length - 1, k))], a = c(i - 1), b = c(i), d = c(i + 1), g = c(i + 2), t = j / 3, h = q => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - g[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + g[q]) * t * t * t); D.push([h(0), h(1)]); } D.push(F[10]);
      const ac = [0]; for (let i = 1; i < D.length; i++) ac.push(ac[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1])); const s = i => 0.5 * ac[i] / ac[D.length - 1] + 0.5 * (D[i][1] - 26.5) / 15.7, H = 21.5, zf = Math.min(z0, zg(9, 34.4, 993.9)) - 0.1;
      for (let i = 0; i + 1 < D.length; i++) { const m = [-(D[i + 1][1] - D[i][1]), D[i + 1][0] - D[i][0]], [a, b] = Q.orden(D[i], D[i + 1], m[0], m[1]), dir = a === D[i]; const sA = dir ? s(i) : 1 - s(i + 1), sB = dir ? s(i + 1) : 1 - s(i); Q.cuadro(a, b, zf, zf + H, 'uI', sA, sB); Q.cuadro(a, b, zB, zf, 'orL', 0.2, 0.4);
        Q.tj([...D[i], zf + H * 0.6], [...D[i + 1], zf + H * 0.6], [17, 34.4, zf + H * 0.6 + 1]); } }
    /* verja del jardín, por el paseo: del convento a la sacristía, con la puerta delante de la iglesia */
    { const tramo = (a, b, fu, fv) => { const L_ = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L_ / 4.3), [p, q] = Q.orden(a, b, fu, fv), en = i => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]; for (let i = 0; i < n; i++) { const A = en(i), B = en(i + 1), z = zg((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 993.8) - 0.15; Q.cuadro(A, B, z, z + 3.1, 'uJ'); Q.cuadro(A, B, z - 1, z, 'uL', 0, 1, 0, .3); } const F = en(n), d = [(q[0] - p[0]) / L_, (q[1] - p[1]) / L_], z = zg(F[0], F[1], 993.8) - 0.15; Q.cuadro(F, [F[0] + d[0] * 0.9, F[1] + d[1] * 0.9], z, z + 3.1, 'uJp'); };
      const U = -4.7; tramo([U, 16.8], [U, 31.9], -1, 0); tramo([U, 36.9], [U, 46.6], -1, 0); tramo([U + 0.9, 46.8], [16.6, 46.8], 0, 1);
      { const z = zg(U, 34.4, 993.8) - 0.1, [a, b] = Q.orden([U, 31.9], [U, 36.1], -1, 0); Q.cuadro(a, b, z, z + 3.2, 'uJg'); } }
    return Q.fin(); }

  const HACE = { palacioSig: palacio, ursulinasSig: ursulinas };
  function lista(api) { if (window.SIGMON_OFF) return []; return SITIOS.map(S => ({ id: S.id, x: S.x, y: S.y, giro: 0, escala: 1, desp: 0, sonda: 20, abs: true, clave: '134_116', r: S.r, gen: () => HACE[S.id](S, (x, y) => api.suelo(x, y)) })); }
  /* ¿esta planta del Catastro (media de sus vértices) es la de uno de los dos? */
  function tapa(p) { if (window.SIGMON_OFF || !p || p.length < 12 || Math.abs(p[0][0] - 134570) > 330) return false; let x = 0, y = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; } return SITIOS.some(S => Math.hypot(x - S.c[0], y - S.c[1]) < 6); }
  return { lista, tapa, HACE, SITIOS, HOJA };
})();
