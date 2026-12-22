/* 22-dic-2026 (Carlos: «podemos usar Gemini para pedir monumentos importantes como iglesias cerca del recorrido»): iglesias de los pueblos, hechas con su lámina de Gemini, sus fotos y su planta del Catastro.
   Cada una es una ficha de IG: sitio, planta que tapa (el motor deja de dibujar la del Catastro), hoja de texturas (recursos/iglesias-g/NOMBRE.jpg) y la función que la levanta.
   Medidas en metros; alturas, de las fotos. IGLESIAS_G_OFF = true antes de cargar las quita todas. Usa los ganchos de sig-monumentos.js (SIGMON.lista y SIGMON.tapa) */
window.IGLESIAS_G = (function () { if (!window.SIGMON || window.IGLESIAS_G_OFF) return null;
  let TEJ = null; function mats(MT) { if (MT.m) return MT.m; const TL = new THREE.TextureLoader(), a = TL.load(MT.tex); a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8;
    if (!TEJ) { const t = TL.load('recursos/tejados/arabe-vieja.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TEJ = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); }
    return MT.m = { MATH: new THREE.MeshLambertMaterial({ map: a, color: new THREE.Color(1.35, 1.34, 1.3), side: THREE.DoubleSide }), MATT: TEJ }; }
  /* taller: origen A, eje e (u) y eje n (v) en el plano del motor (x este, y norte); la malla va relativa al sitio S */
  function taller(S, A, e, n, MT) { const HOJA = MT.hoja, TW = MT.w, TH = MT.h;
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
    const fin = () => { const { MATH, MATT } = mats(MT); const G = new THREE.Group(), mk = (M, mat) => { if (!M.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(M.u, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; G.add(m); }; mk(H, MATH); mk(T, MATT); G.userData.tri = (H.p.length + T.p.length) / 9; return G; };
    return { W, mundo, cuadro, orden, pared, tejado, tejado4, anillo, cuerpo, patio, cadena, caja, plano, tj, tri, H, T, uvc, fin }; }

  /* añadidos al taller: cuadro con la cara de arriba en cuesta, hastial y nido de cigüeña */
  function mas(Q) { Q.trap = (a, b, z0, za, zb, k, alto = 4) => { const p = Q.W(a[0], a[1], z0), q = Q.W(b[0], b[1], z0), r = Q.W(b[0], b[1], zb), o = Q.W(a[0], a[1], za), u = (s, t) => Q.uvc(k, s, Math.min(1, t)), L = Math.min(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / alto);
      Q.tri(Q.H, p, q, r, u(0, 0), u(L, 0), u(L, (zb - z0) / alto)); Q.tri(Q.H, p, r, o, u(0, 0), u(L, (zb - z0) / alto), u(0, (za - z0) / alto)); };
    /* hastial de este a oeste (u fija): de z0 a los dos faldones, con la cumbrera en vc */
    Q.hastial = (u, v0, v1, vc, z0, ze0, ze1, zc, k) => { const n = Math.ceil((v1 - v0) / 2), z = v => v < vc ? ze0 + (zc - ze0) * (v - v0) / (vc - v0) : ze1 + (zc - ze1) * (v1 - v) / (v1 - vc), V = [vc]; for (let i = 0; i <= n; i++) V.push(v0 + (v1 - v0) * i / n); V.sort((a, b) => a - b); for (let i = 0; i + 1 < V.length; i++) if (V[i + 1] - V[i] > 0.01) Q.trap([u, V[i]], [u, V[i + 1]], z0, z(V[i]), z(V[i + 1]), k); };
    Q.nido = (u, v, z, r) => { const N = 9; for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832, P = (t, q, h) => Q.W(u + Math.cos(t) * q, v + Math.sin(t) * q, z + h), s = [Q.uvc('nid', k / N, 0), Q.uvc('nid', (k + 1) / N, 0), Q.uvc('nid', (k + 1) / N, 1), Q.uvc('nid', k / N, 1)]; Q.tri(Q.H, P(a, r * 0.7, 0), P(b, r * 0.7, 0), P(b, r, r * 0.75), s[0], s[1], s[2]); Q.tri(Q.H, P(a, r * 0.7, 0), P(b, r, r * 0.75), P(a, r, r * 0.75), s[0], s[2], s[3]); Q.tri(Q.H, P(a, r, r * 0.75), P(b, r, r * 0.75), P(0, 0, r * 0.6), s[0], s[1], s[2]); } };
    /* pieza suelta sobre una pared: centro, ancho, z de abajo y alto */
    Q.pone = (u, v, fu, fv, w, z, h, k, sal = 0.05) => { const du = Math.abs(fv) * w / 2, dv = Math.abs(fu) * w / 2, [a, b] = Q.orden([u + fu * sal - du, v + fv * sal - dv], [u + fu * sal + du, v + fv * sal + dv], fu, fv); Q.cuadro(a, b, z, z + h, k); };
    return Q; }

  /* ---- Soto del Real · Inmaculada Concepción. u hacia el este-sureste (ábside y plaza del Rollo), v hacia el nor-noreste ---- */
  function soto(S, suelo, MT) { const Q = mas(taller(S, [37854, 81471], [0.872, -0.489], [0.489, 0.872], MT)), zg = (u, v, alt) => { const [x, y] = Q.mundo(u, v), z = suelo(x, y); return z == null ? alt : z; };
    const z0 = zg(-1, -13, 916.4) + 0.15, zB = z0 - 4, M3 = h => [{ h: h / 3, k: () => 'mu', l: 'mu' }, { h: h / 3, k: () => 'mu', l: 'mu' }, { h: h / 3, k: () => 'mu', l: 'mu' }];
    /* cabecera alta y ábside plano de la plaza */
    const HC = 11, zC = z0 + HC; Q.cuerpo(5.3, -7.6, 15.4, 11.3, 'v0 v1 u0 u1', zB, z0, M3(HC), 3.6, 'mu', 'ale'); Q.cuerpo(15.4, -3.7, 19.3, 6.7, 'v0 v1', zB, z0, M3(HC), 3.6, 'mu', 'ale');
    { const [a, b] = Q.orden([19.3, -3.7], [19.3, 6.7], 1, 0); Q.cuadro(a, b, z0, zC, 'abs'); Q.pared([19.3, -3.7], [19.3, 6.7], 1, 0, zB, z0, [], 3.6, 'mu'); }
    for (const [a, b, fu, fv] of [[[5.3, -7.6], [15.4, -7.6], 0, -1], [[5.3, 11.3], [15.4, 11.3], 0, 1], [[15.4, 6.7], [15.4, 11.3], 1, 0], [[15.4, -7.6], [15.4, -3.7], 1, 0], [[15.4, 6.7], [19.3, 6.7], 0, 1], [[15.4, -3.7], [19.3, -3.7], 0, -1]]) { const d = 0.14, [p, q] = Q.orden([a[0] + fu * d, a[1] + fv * d], [b[0] + fu * d, b[1] + fv * d], fu, fv); Q.cuadro(p, q, z0 + 8.1, z0 + 8.55, 'cor'); Q.plano([[a[0], a[1]], [b[0], b[1]], [b[0] + fu * d, b[1] + fv * d], [a[0] + fu * d, a[1] + fv * d]], z0 + 8.55, 'gra'); }
    Q.tejado(5.3, -7.6, 15.4, 11.3, zC, 0.42, [1, 1], 0.45); Q.tejado(9, -3.7, 19.3, 6.7, zC, 0.4, [0, 1], 0.45);
    Q.pone(8.9, -7.6, 0, -1, 1.35, z0 + 8.75, 1.9, 'ven'); Q.pone(17.3, -3.7, 0, -1, 0.7, z0 + 8.8, 1.1, 'ven');
    /* contrafuertes de sillería, con su remate en cuesta */
    const contra = (u0, v0, u1, v1, h) => { for (let z = z0 + h; z > zB + 0.01; z -= 3.4) Q.caja(u0, v0, u1, v1, Math.max(zB, z - 3.4), z, 'con'); Q.tejado(u0, v0, u1, v1, z0 + h, 0.5, [1, 1], 0.08); };
    contra(4.4, -8.9, 5.9, -7.4, 10.3); contra(14.6, -8.6, 15.9, -7.4, 9.4); contra(14.5, 11.1, 16.1, 12.5, 9.6); contra(4.5, 11.1, 5.9, 12.4, 9.6); contra(19, 6.1, 20.1, 7.3, 9); contra(19, -4.3, 20.1, -3.2, 9);
    /* sacristía baja del sureste */
    Q.cuerpo(15.6, -8.1, 19.9, -3.7, 'v0 u1', zB, z0, M3(6.8), 3.6, 'mu', 'ale'); Q.tejado(15.3, -8.1, 19.9, -3.4, z0 + 6.8, 0.35, [1, 1], 0.35); Q.pone(19.9, -6, 1, 0, 0.7, z0 + 4.9, 1, 'ven');
    /* nave a dos aguas, más baja: cumbrera en v 2,2 */
    const zN = z0 + 8, zM = z0 + 10.6, zS = z0 + 7.2, MN = h => [{ h: h / 2, k: () => 'mu', l: 'mu' }, { h: h / 2, k: () => 'mu', l: 'mu' }], BL = h => [{ h, k: () => 'bl', l: 'bl' }];
    Q.pared([-7.7, 10.3], [5.3, 10.3], 0, 1, zB, z0, MN(8), 3.6, 'mu', 'ale'); Q.pared([-7.7, -6.9], [5.3, -6.9], 0, -1, zB, z0, [{ h: 3.6, k: () => 'bl', l: 'bl' }, { h: 3.6, k: () => 'bl', l: 'bl' }], 4.5, 'mu', 'ale');
    Q.pared([-7.7, -6.9], [-7.7, 10.3], -1, 0, zB, z0, M3(7.2), 3.6, 'mu'); Q.hastial(-7.7, -6.9, 10.3, 2.2, zS, zS, zN, zM, 'mu');
    { const e = 0.45, a = zS - e * 0.37, b = zN - e * 0.32; Q.tj([-8, -6.9 - e, a], [5.5, -6.9 - e, a], [5.5, 2.2, zM + 0.03], [-8, 2.2, zM + 0.03]); Q.tj([5.5, 10.3 + e, b], [-8, 10.3 + e, b], [-8, 2.2, zM + 0.03], [5.5, 2.2, zM + 0.03]); }
    { const zp = Math.max(z0, zg(-3.6, 11.6, z0 + 1.6)); Q.pone(-3.6, 10.3, 0, 1, 2.7, zp - 0.1, 3.2, 'pue'); }
    /* anejos encalados: garaje entre la torre y la nave (norte) y el cuerpo del suroeste */
    { const zp = Math.max(z0, zg(-10.5, 11.6, z0 + 1.5)), h = zp + 3.1; Q.pared([-13.5, 10.3], [-7.7, 10.3], 0, 1, zB, zp, BL(3.1), 6, 'mu'); Q.pared([-13.5, 7.8], [-13.5, 10.3], -1, 0, zB, zp, BL(3.1), 6, 'mu'); Q.pone(-11.6, 10.3, 0, 1, 2.9, zp, 2.3, 'gar'); Q.pone(-8.8, 10.3, 0, 1, 1, zp, 2.1, 'pat'); Q.tj([-7.6, 10.7, h - 0.05], [-13.8, 10.7, h - 0.05], [-13.8, 6.5, h + 1.2], [-7.6, 6.5, h + 1.2]); Q.pared([-13.5, 6.5], [-7.7, 6.5], 0, 1, zp, zp + 3, BL(2.2), 6, 'bl'); Q.tj([-7.6, 6.8, zp + 5.1], [-13.8, 6.8, zp + 5.1], [-13.8, 1.8, zp + 5.9], [-7.6, 1.8, zp + 5.9]); }
    Q.cuerpo(-13.5, -8.4, -7.7, 6.5, 'v0 u0', zB, z0, BL(3.5), 6, 'mu', 'ale'); Q.tj([-14, -8.9, z0 + 3.4], [-7.6, -8.9, z0 + 3.4], [-7.6, 1.8, z0 + 6.4], [-14, 1.8, z0 + 6.4]); Q.trap([-13.5, 1.8], [-13.5, -8.4], z0 + 3.4, z0 + 6.3, z0 + 3.5, 'bl', 7); Q.pone(-10.6, -8.4, 0, -1, 1.1, z0, 2.2, 'gar'); Q.pone(-12.4, -8.4, 0, -1, 0.9, z0 + 1.1, 1.2, 'ven');
    /* torre: la cara de la lámina en los cuatro lados */
    { const T = [-19.6, 1.9, -13.5, 7.8], H = 16.2; for (const [a, b, fu, fv] of [[[T[0], T[1]], [T[2], T[1]], 0, -1], [[T[0], T[3]], [T[2], T[3]], 0, 1], [[T[0], T[1]], [T[0], T[3]], -1, 0], [[T[2], T[1]], [T[2], T[3]], 1, 0]]) { const [p, q] = Q.orden(a, b, fu, fv); Q.cuadro(p, q, z0 + 0.3, z0 + H, 'tor'); Q.pared(a, b, fu, fv, zB, z0 + 0.3, [], 3.6, 'mu'); }
      const zc = Q.tejado(T[0], T[1], T[2], T[3], z0 + H, 0.42, [1, 1], 0.35), cu = (T[0] + T[2]) / 2, cv = (T[1] + T[3]) / 2; Q.nido(cu + 0.7, cv - 0.4, zc - 0.55, 0.75); Q.nido(cu - 0.6, cv + 0.6, zc - 0.5, 0.65); Q.nido(T[0] + 0.3, T[3] - 0.3, z0 + H, 0.5); Q.nido(T[2] - 0.2, T[1] + 0.3, z0 + H, 0.5);
      Q.caja(cu - 0.03, cv - 0.03, cu + 0.03, cv + 0.03, zc - 0.2, zc + 1.9, 'hie'); Q.caja(cu - 0.35, cv - 0.03, cu + 0.35, cv + 0.03, zc + 1.3, zc + 1.36, 'hie'); }
    for (const [u, v, d] of [[6.2, -6.4, .5], [14.6, 10.4, .6], [18.6, 5.8, .75], [18.7, -2.6, .7], [18.6, 1.6, .75], [14.9, -6.6, .55], [6.3, 10.3, .5]]) Q.nido(u, v, zC + 0.05, d);
    /* pórtico del mediodía: tres columnas de granito, muro encalado, puerta de arco */
    { const u0 = -7.4, u1 = 4.6, va = -11, vb = -6.9, zp = z0, za = zp + 3.35; Q.plano([[u0, va - 0.3], [u1, va - 0.3], [u1, vb], [u0, vb]], zp + 0.02, 'pat'); { const [p, q] = Q.orden([u0, va - 0.3], [u1, va - 0.3], 0, -1); Q.cuadro(p, q, zB, zp + 0.02, 'gra'); }
      Q.pone(1.2, vb, 0, -1, 2.5, zp + 0.02, 3.35, 'por', 0.06); Q.pone(-3.9, vb, 0, -1, 0.95, zp + 1.25, 1.4, 'ven', 0.06);
      for (const u of [-4.2, -0.9, 3.4]) { Q.caja(u - 0.36, va - 0.36, u + 0.36, va + 0.36, zB, zp + 0.75, 'gra'); Q.caja(u - 0.2, va - 0.2, u + 0.2, va + 0.2, zp + 0.75, za - 0.3, 'col'); Q.caja(u - 0.32, va - 0.32, u + 0.32, va + 0.32, za - 0.3, za - 0.05, 'gra'); }
      Q.caja(u0, va - 0.14, u1, va + 0.14, za - 0.05, za + 0.2, 'mad'); const zt = za + 0.2, zh = zt + 1.5; for (const u of [u0, u1]) Q.trap([u, va], [u, vb], zB, zt, zh, 'bl', 9); Q.tj([u0 - 0.3, va - 0.5, zt - 0.15], [u1 + 0.3, va - 0.5, zt - 0.15], [u1 + 0.3, vb, zh], [u0 - 0.3, vb, zh]); }
    /* el Rollo de la plaza, frente al ábside */
    { const u = 29.8, v = 7.4, z = zg(u, v, 917) - 0.3; Q.caja(u - 2, v - 2, u + 2, v + 2, z, z + 0.6, 'gra'); Q.caja(u - 1.3, v - 1.3, u + 1.3, v + 1.3, z, z + 0.9, 'gra'); Q.caja(u - 0.5, v - 0.5, u + 0.5, v + 0.5, z, z + 2, 'gra'); Q.caja(u - 0.27, v - 0.27, u + 0.27, v + 0.27, z + 2, z + 5.6, 'gra'); Q.caja(u - 0.5, v - 0.5, u + 0.5, v + 0.5, z + 5.6, z + 5.8, 'gra'); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) Q.caja(u + a * 0.34 - 0.07, v + b * 0.34 - 0.07, u + a * 0.34 + 0.07, v + b * 0.34 + 0.07, z + 5.8, z + 6.5, 'gra'); Q.caja(u - 0.5, v - 0.5, u + 0.5, v + 0.5, z + 6.5, z + 6.75, 'gra'); Q.caja(u - 0.04, v - 0.04, u + 0.04, v + 0.04, z + 6.75, z + 7.5, 'gra'); Q.caja(u - 0.04, v - 0.25, u + 0.04, v + 0.25, z + 7.15, z + 7.23, 'gra'); }
    return Q.fin(); }

  const IG = [
    { id: 'igSoto', nombre: 'Inmaculada Concepción · Soto del Real', x: 37854, y: 81471, r: 23, clave: '37_81', haz: soto, mt: { tex: 'recursos/iglesias-g/soto.jpg?v=1', w: 1024, h: 1024, hoja: {"tor": [4, 4, 215, 563], "abs": [227, 4, 254, 292], "con": [489, 4, 40, 274], "uE": [537, 4, 30, 203], "pue": [575, 4, 211, 250], "mu": [794, 4, 181, 181], "uL": [4, 575, 134, 134], "por": [146, 575, 126, 170], "blz": [280, 575, 117, 162], "col": [405, 575, 11, 98], "bl": [424, 575, 128, 96], "ven": [560, 575, 78, 124], "vb": [646, 575, 116, 113], "sil": [770, 575, 20, 75], "pat": [798, 575, 64, 64], "gra": [870, 575, 64, 64], "gar": [942, 575, 64, 64], "hie": [4, 753, 64, 64], "mad": [76, 753, 64, 64], "nid": [148, 753, 48, 26], "ale": [204, 753, 305, 19], "cor": [517, 753, 170, 10]} } }
  ];
  const lista0 = SIGMON.lista, tapa0 = SIGMON.tapa;
  SIGMON.lista = api => { try { const Z = window.C5 && C5.zonasMonumento && C5.zonasMonumento(); if (Array.isArray(Z)) for (const S of IG) if (!Z.some(q => q[3] === S.id)) Z.push([S.x, S.y, S.r, S.id]); } catch (e) {}
    return lista0(api).concat(IG.map(S => ({ id: S.id, x: S.x, y: S.y, giro: 0, escala: 1, desp: 0, sonda: 20, abs: true, clave: S.clave, r: S.r + 12, gen: () => S.haz(S, (x, y) => api.suelo(x, y), S.mt) }))); };
  SIGMON.tapa = p => { if (tapa0(p)) return true; if (!p || !p.length) return false; const q0 = p[0]; for (const S of IG) { if (Math.abs(q0[0] - S.x) > 60 || Math.abs(q0[1] - S.y) > 60) continue; let x = 0, y = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; } if (Math.hypot(x - S.x, y - S.y) < 8) return true; } return false; };
  return { IG, taller, mas }; })();
