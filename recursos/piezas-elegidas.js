/* SIMULADOR NUEVO · piezas copiadas del simulador (index de la R40/limpia), sólo las elegidas y lo que usan por dentro (4-dic-2026).
   Elegidas: mesDeEstacion (colores del suelo según el mes), geoCastilloSig y geoCatedralSig (castillo-Parador y catedral de Sigüenza, hechos a mano), grupoSingular.
   Lo que usan por dentro (sacado con un lector de JavaScript, no a ojo): $, estacionElegida, obraEdif, matsCasa, matSillar, matsPueblo, matSillarRojo, calidad, matAzotea, TEX_EDIF, matsEdif, texEdif, matMampuesto, CALIDADES.
   Nada más del simulador viejo. */
function mesDeEstacion(){ let v = 'auto'; try { v = ($('estacion3d') && $('estacion3d').value) || 'auto'; } catch(e) {} if (v === 'azar') v = estacionElegida(); return v === 'auto' ? new Date().getMonth() : ({ invierno: 0, primavera: 3, verano: 6, 'otoño': 9 })[v]; }
function geoCastilloSig(){
  const C = h => new THREE.Color(h), O = obraEdif(), mats = Object.assign({}, matsCasa(), { sillar: matSillar() }), piedra = C(0xffffff), piedra2 = C(0xeedcc0), hueco = C(0x2a2520), madera = C(0x5b3a22), teja = C(0xc9a593);
  const X = 40, Z = 30, H = 13, P = 1.3, fondoAla = 11;   /* cuerpo de 80 × 60 m, muros de 13 m, almenas de 1,3 m */
  const almenas = (ax, az, bx, bz, y, e = 0.9) => { const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 1.7), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let i = 0; i < n; i++) { const s = (i + 0.25) * L / n, t = (i + 0.75) * L / n, p = [ax + ux * s, az + uz * s], q = [ax + ux * t, az + uz * t];
      O.caja('sillar', Math.min(p[0], q[0]) - (uz ? e / 2 : 0), y, Math.min(p[1], q[1]) - (ux ? e / 2 : 0), Math.max(p[0], q[0]) + (uz ? e / 2 : 0), y + P, Math.max(p[1], q[1]) + (ux ? e / 2 : 0), piedra2, 1.5, 1.5); } };
  const cilindro = (cx, cz, r, h, n = 18) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832;
      O.quad('sillar', [cx + r * Math.cos(a), -1, cz + r * Math.sin(a)], [cx + r * Math.cos(b), -1, cz + r * Math.sin(b)], [cx + r * Math.cos(b), h, cz + r * Math.sin(b)], [cx + r * Math.cos(a), h, cz + r * Math.sin(a)], piedra, 2.5, 2.5);
      O.tri('liso', [cx, h, cz], [cx + r * Math.cos(b), h, cz + r * Math.sin(b)], [cx + r * Math.cos(a), h, cz + r * Math.sin(a)], C(0x9d8a72));
      if (i % 2 === 0) { const r2 = r + 0.15; O.quad('sillar', [cx + r2 * Math.cos(a), h, cz + r2 * Math.sin(a)], [cx + r2 * Math.cos(b), h, cz + r2 * Math.sin(b)], [cx + r2 * Math.cos(b), h + P, cz + r2 * Math.sin(b)], [cx + r2 * Math.cos(a), h + P, cz + r2 * Math.sin(a)], piedra2, 1.5, 1.5);
        O.quad('sillar', [cx + (r2 - 0.9) * Math.cos(b), h, cz + (r2 - 0.9) * Math.sin(b)], [cx + (r2 - 0.9) * Math.cos(a), h, cz + (r2 - 0.9) * Math.sin(a)], [cx + (r2 - 0.9) * Math.cos(a), h + P, cz + (r2 - 0.9) * Math.sin(a)], [cx + (r2 - 0.9) * Math.cos(b), h + P, cz + (r2 - 0.9) * Math.sin(b)], piedra2, 1.5, 1.5); } }
    O.caja('sillar', cx - r - 0.2, h - 0.5, cz - 0.2, cx - r + 0.1, h, cz + 0.2, piedra2, 1, 1); };   /* matacán insinuado */
  const torre = (x0, z0, x1, z1, h) => { O.caja('sillar', x0, -1, z0, x1, h, z1, piedra, 2.5, 2.5); O.caja('liso', x0 + 0.5, h - 0.05, z0 + 0.5, x1 - 0.5, h + 0.02, z1 - 0.5, C(0x9d8a72));
    O.caja('sillar', x0 - 0.3, h - 0.9, z0 - 0.3, x1 + 0.3, h - 0.4, z1 + 0.3, piedra2, 1.5, 1.5);   /* cordón bajo las almenas */
    almenas(x0, z1, x1, z1, h); almenas(x1, z0, x0, z0, h); almenas(x1, z1, x1, z0, h); almenas(x0, z0, x0, z1, h); };
  // cuerpo: cuatro muros exteriores con su cordón y almenas, alas alrededor del patio con tejado de teja hacia dentro
  for (const [a, b] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) {
    O.quad('sillar', [a[0], -1.5, a[1]], [b[0], -1.5, b[1]], [b[0], H, b[1]], [a[0], H, a[1]], piedra, 2.5, 2.5);
    const nx = Math.sign(b[1] - a[1]) * -1 || 0, nz = Math.sign(b[0] - a[0]) || 0, o = 0.25;
    O.caja('sillar', Math.min(a[0], b[0]) + Math.min(0, nx) * o - (nz ? 0 : 0), H - 1.0, Math.min(a[1], b[1]) + Math.min(0, nz) * o, Math.max(a[0], b[0]) + Math.max(0, nx) * o, H - 0.6, Math.max(a[1], b[1]) + Math.max(0, nz) * o, piedra2, 1.5, 1.5);
    almenas(a[0], a[1], b[0], b[1], H); }
  const xi = X - fondoAla, zi = Z - fondoAla, hi = H - 2;
  for (const [a, b] of [[[-xi, zi], [xi, zi]], [[xi, zi], [xi, -zi]], [[xi, -zi], [-xi, -zi]], [[-xi, -zi], [-xi, zi]]]) O.quad('revoco', [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], C(0xeadcc0), 1.5, 1.5);
  // tejados de las alas: de la almena hacia el patio
  const yR = H - 0.2; for (const [p, q, r, s] of [[[-X, Z], [X, Z], [xi, zi], [-xi, zi]], [[X, Z], [X, -Z], [xi, -zi], [xi, zi]], [[X, -Z], [-X, -Z], [-xi, -zi], [xi, -zi]], [[-X, -Z], [-X, Z], [-xi, zi], [-xi, -zi]]])
    O.quad('teja', [r[0], hi, r[1]], [s[0], hi, s[1]], [p[0] * 0.97, yR, p[1] * 0.97], [q[0] * 0.97, yR, q[1] * 0.97], teja, 1, 1);
  O.quad('sillar', [-xi, 0.02, zi], [xi, 0.02, zi], [xi, 0.02, -zi], [-xi, 0.02, -zi], C(0xbfb2a0), 2, 2);   /* patio empedrado */
  for (let x = -xi + 2; x < xi - 1; x += 4) O.caja('sillar', x - 0.3, 0, zi - 0.3, x + 0.3, 3.6, zi + 0.3, piedra2, 1, 1);   /* soportal del patio */
  // torres: las de las esquinas cuadradas (la del homenaje, al noroeste, más alta y más ancha), cubos a media fachada en los lados
  torre(-X - 3, Z - 10, -X + 10, Z + 3, 21); torre(X - 9, Z - 9, X + 2, Z + 2, 17); torre(X - 9, -Z - 2, X + 2, -Z + 9, 17); torre(-X - 2, -Z - 2, -X + 9, -Z + 9, 18);
  cilindro(X + 0.5, 0, 4, H + 1.5); cilindro(-X - 0.5, 0, 4, H + 1.5); cilindro(0, -Z - 0.5, 4, H + 1.5);
  // fachada norte: los dos cubos de la puerta, arco apuntado con dovelas y el escudo encima
  cilindro(-7, Z + 1, 4.6, H + 4); cilindro(7, Z + 1, 4.6, H + 4);
  { const w = 4.2, hp = 5.2, z = Z + 0.05, n = 10; O.quad('liso', [-w / 2, 0, z], [w / 2, 0, z], [w / 2, hp, z], [-w / 2, hp, z], hueco);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI / 3, b = (i + 1) / n * Math.PI / 3, cxA = -s * w / 2;   /* arco apuntado: dos arcos de radio w */
      const P1 = [cxA + s * w * Math.cos(a), hp + w * Math.sin(a)], P2 = [cxA + s * w * Math.cos(b), hp + w * Math.sin(b)];
      O.tri('liso', [s < 0 ? P2[0] : P1[0], s < 0 ? P2[1] : P1[1], z], [s < 0 ? P1[0] : P2[0], s < 0 ? P1[1] : P2[1], z], [0, hp, z], hueco);
      const R = w + 0.7, Q1 = [cxA + s * R * Math.cos(a), hp + R * Math.sin(a)], Q2 = [cxA + s * R * Math.cos(b), hp + R * Math.sin(b)];
      O.quad('sillar', [P1[0], P1[1], z + 0.08], [P2[0], P2[1], z + 0.08], [Q2[0], Q2[1], z + 0.08], [Q1[0], Q1[1], z + 0.08], piedra2, 1, 1); }
    O.caja('liso', -1.1, hp + 4.8, Z, 1.1, hp + 7.2, Z + 0.25, C(0xc9a978)); O.caja('liso', -0.8, hp + 5.1, Z + 0.25, 0.8, hp + 6.9, Z + 0.32, C(0xa8885a)); }   /* escudo */
  // ventanas del parador en los cuatro muros: tres hileras, con algún balcón de madera
  const VK = ['ventana3', 'ventana', 'ventana4'];
  for (const [a, b, nx, nz] of [[[-X, Z], [X, Z], 0, 1], [[X, Z], [X, -Z], 1, 0], [[X, -Z], [-X, -Z], 0, -1], [[-X, -Z], [-X, Z], -1, 0]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let s = 14; s < L - 13; s += 4.6) { const px = a[0] + ux * s, pz = a[1] + uz * s; if (nz > 0 && Math.abs(px) < 13) continue; if (Math.abs(px) < 6 && Math.abs(pz) < 6) continue;
      for (const [y, h, k] of [[4.2, 1.7, 0], [7.4, 1.9, 1], [10.4, 1.4, 2]]) { const w = k === 2 ? 0.9 : 1.1, o = 0.05, A = [px - ux * w / 2 + nx * o, pz - uz * w / 2 + nz * o], B = [px + ux * w / 2 + nx * o, pz + uz * w / 2 + nz * o];
        O.quad(VK[k], [A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + h, B[1]], [A[0], y + h, A[1]], madera, w, h);
        if (k === 1 && (Math.round(s / 4.6) % 3 === 0)) { const sal = 0.8; O.caja('liso', Math.min(A[0], B[0] + nx * sal) - (uz ? 0.3 : 0), y - 0.2, Math.min(A[1], B[1] + nz * sal) - (ux ? 0.3 : 0), Math.max(A[0], B[0] + nx * sal) + (uz ? 0.3 : 0), y, Math.max(A[1], B[1] + nz * sal) + (ux ? 0.3 : 0), madera);
          O.caja('liso', Math.min(A[0], B[0] + nx * sal) - (uz ? 0.3 : 0), y + 0.9, Math.min(A[1], B[1] + nz * sal) - (ux ? 0.3 : 0), Math.max(A[0], B[0] + nx * sal) + (uz ? 0.3 : 0), y + 1.0, Math.max(A[1], B[1] + nz * sal) + (ux ? 0.3 : 0), madera); } } } }
  // barbacana delante de la fachada: muro bajo almenado con su puerta, y la plaza enlosada dentro
  { const zb = Z + 13, xb = 30, hb = 3.6;
    for (const [x0, x1] of [[-xb, -3.5], [3.5, xb]]) { O.caja('sillar', x0, -1.5, zb - 1, x1, hb, zb, piedra, 2.5, 2.5); almenas(x0, zb - 0.5, x1, zb - 0.5, hb, 1); }
    for (const x of [-xb, xb - 1]) { O.caja('sillar', x, -1.5, Z + 2, x + 1, hb, zb, piedra, 2.5, 2.5); almenas(x + 0.5, Z + 2, x + 0.5, zb, hb, 1); }
    for (const x of [-3.5, 2.3]) O.caja('sillar', x, -1.5, zb - 1.6, x + 1.2, hb + 1.6, zb + 0.4, piedra2, 1, 1);
    O.quad('sillar', [-xb, 0.03, zb], [xb, 0.03, zb], [xb, 0.03, Z], [-xb, 0.03, Z], C(0xc4b49c), 2, 2); }
  return { partes: O.cerrar(mats), tipo: 'castillo' }; }
function geoCatedralSig(){
  const C = h => new THREE.Color(h), O = obraEdif(), MP = matsPueblo(), mats = Object.assign({}, MP, { sillar: matSillar(), roja: matSillarRojo(), teja: MP.tejaV });
  const P0 = C(0xffffff), canto = C(0xece0c8), hueco = C(0x221d19), hierro = C(0x24262a), teja = C(0xe8dccc), K = 'roja';
  const x0 = -48, zc = 18, W = 34, hw = W / 2;   /* fachada en x0; la iglesia en la mitad sur de la planta, el claustro al norte */
  const P3 = (eje, c, u, y) => eje === 'z' ? [u, y, c] : [c, y, u];
  const disco = (eje, c, uc, yc, r, col) => { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283; O.tri('liso', P3(eje, c, uc, yc), P3(eje, c, uc + r * Math.cos(a), yc + r * Math.sin(a)), P3(eje, c, uc + r * Math.cos(b), yc + r * Math.sin(b)), col); } };
  const anillo = (eje, c, uc, yc, r0, r1, k, col, n = 14, mitad) => { const fin = mitad ? n / 2 : n; for (let i = 0; i < fin; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283;
    O.quad(k, P3(eje, c, uc + r0 * Math.cos(a), yc + r0 * Math.sin(a)), P3(eje, c, uc + r0 * Math.cos(b), yc + r0 * Math.sin(b)), P3(eje, c, uc + r1 * Math.cos(b), yc + r1 * Math.sin(b)), P3(eje, c, uc + r1 * Math.cos(a), yc + r1 * Math.sin(a)), col, 1, 1); } };
  const arco = (eje, c, uc, y0, w, h, rosca) => { const r = w / 2, hj = y0 + h - r; O.quad('liso', P3(eje, c, uc - r, y0), P3(eje, c, uc + r, y0), P3(eje, c, uc + r, hj), P3(eje, c, uc - r, hj), hueco);
    for (let i = 0; i < 8; i++) { const a = Math.PI * i / 8, b = Math.PI * (i + 1) / 8; O.tri('liso', P3(eje, c, uc, hj), P3(eje, c, uc + r * Math.cos(a), hj + r * Math.sin(a)), P3(eje, c, uc + r * Math.cos(b), hj + r * Math.sin(b)), hueco); }
    if (rosca) anillo(eje, c + (eje === 'x' ? -0.02 : 0.02), uc, hj, r, r + rosca, 'sillar', canto, 16, true); };
  const almenas = (xa, za, xb, zb, y) => { const L = Math.hypot(xb - xa, zb - za), n = Math.floor(L / 1.6), ux = (xb - xa) / L, uz = (zb - za) / L;
    for (let i = 0; i < n; i++) { const s0 = (i + 0.25) * L / n, s1 = (i + 0.75) * L / n, p = [xa + ux * s0, za + uz * s0], q = [xa + ux * s1, za + uz * s1];
      O.caja(K, Math.min(p[0], q[0]) - (uz ? 0.45 : 0), y, Math.min(p[1], q[1]) - (ux ? 0.45 : 0), Math.max(p[0], q[0]) + (uz ? 0.45 : 0), y + 1.3, Math.max(p[1], q[1]) + (ux ? 0.45 : 0), P0, 1.5, 1.5); } };
  const pinaculo = (x, y, z, s) => { O.caja('sillar', x - 0.3 * s, y, z - 0.3 * s, x + 0.3 * s, y + 1.2 * s, z + 0.3 * s, canto, 1, 1); const ap = [x, y + 2.2 * s, z], Q = [[x - 0.32 * s, y + 1.2 * s, z - 0.32 * s], [x + 0.32 * s, y + 1.2 * s, z - 0.32 * s], [x + 0.32 * s, y + 1.2 * s, z + 0.32 * s], [x - 0.32 * s, y + 1.2 * s, z + 0.32 * s]]; for (let i = 0; i < 4; i++) O.tri('sillar', Q[i], Q[(i + 1) % 4], ap, canto, 1); };
  // naves: central alta y laterales más bajas, con contrafuertes; crucero; cabecera con girola y ábside alto
  const xn0 = x0 + 12, xn1 = x0 + 70, Hc = 22, Hl = 13, wc = 6;
  O.caja(K, xn0, -2, zc - wc, xn1, Hc, zc + wc, P0, 2.4, 2.4, true);
  for (const sg of [-1, 1]) { O.caja(K, xn0, -2, sg > 0 ? zc + wc : zc - hw, xn1, Hl, sg > 0 ? zc + hw : zc - wc, P0, 2.4, 2.4, true);
    O.quad('teja', [xn0, Hl - 0.1, zc + sg * (hw + 0.5)], [xn1, Hl - 0.1, zc + sg * (hw + 0.5)], [xn1, Hl + 3.2, zc + sg * wc], [xn0, Hl + 3.2, zc + sg * wc], teja, 1, 1);
    for (let x = xn0 + 5; x < xn1 - 2; x += 7.5) { O.caja(K, x - 0.8, -2, sg > 0 ? zc + hw : zc - hw - 1.6, x + 0.8, Hl - 1.5, sg > 0 ? zc + hw + 1.6 : zc - hw, P0, 1.5, 1.5); O.caja('liso', x - 1.8 + 3.75, 6.5, zc + sg * (hw + 0.02) - 0.02, x + 3.75 - 1.2, 10.5, zc + sg * (hw + 0.02) + 0.02, hueco);
      O.caja('liso', x - 0.6 + 3.75, Hc - 6.5, zc + sg * (wc + 0.02) - 0.02, x + 0.6 + 3.75, Hc - 2.5, zc + sg * (wc + 0.02) + 0.02, hueco); } }   /* ventanales de las laterales y de la nave alta */
  O.quad('teja', [xn0, Hc - 0.1, zc + wc + 0.5], [xn1, Hc - 0.1, zc + wc + 0.5], [xn1, Hc + 3.2, zc], [xn0, Hc + 3.2, zc], teja, 1, 1); O.quad('teja', [xn1, Hc - 0.1, zc - wc - 0.5], [xn0, Hc - 0.1, zc - wc - 0.5], [xn0, Hc + 3.2, zc], [xn1, Hc + 3.2, zc], teja, 1, 1);
  const xt0 = x0 + 55, xt1 = x0 + 67; O.caja(K, xt0, -2, zc - hw - 5, xt1, Hc - 2, zc + hw + 5, P0, 2.4, 2.4, true);   /* crucero */
  /* (fotos de Carlos desde la plaza Mayor) crucero sur: gran rosetón y portada renacentista con frontón; torre alta y estrecha entre nave y crucero */
  { const zs = zc + hw + 5.06, xm = (xt0 + xt1) / 2; anillo('z', zs + 0.02, xm, 14, 3.2, 3.9, 'sillar', canto, 22); disco('z', zs + 0.01, xm, 14, 3.2, hueco);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; O.caja('sillar', xm + Math.cos(a) * 1.7 - 0.08, 14 + Math.sin(a) * 1.7 - 0.08, zs, xm + Math.cos(a) * 1.7 + 0.08, 14 + Math.sin(a) * 1.7 + 0.08, zs + 0.08, canto, 1, 1); }
    O.caja('sillar', xm - 3.4, -0.5, zs, xm + 3.4, 9.2, zs + 0.6, C(0xeadcc4), 1.5, 1.5); arco('z', zs + 0.62, xm, 0, 2.4, 5.4, 0.3);
    for (const dx of [-2.6, -1.8, 1.8, 2.6]) O.caja('sillar', xm + dx - 0.22, 0.6, zs + 0.6, xm + dx + 0.22, 7.6, zs + 1.0, canto, 1, 1);
    O.caja('sillar', xm - 3.6, 7.6, zs + 0.5, xm + 3.6, 8.2, zs + 1.1, canto, 1, 1); O.tri('sillar', [xm - 3.6, 8.2, zs + 1.05], [xm + 3.6, 8.2, zs + 1.05], [xm, 10.2, zs + 1.05], canto, 1);
    disco('z', zs + 1.07, xm, 9, 0.45, C(0xbfa77e)); }   /* 7-dic (Carlos: «en la catedral las ventanas están separadas de la pared»): quitados los dos ventanales a los lados del crucero, que quedaban 5 m por delante del muro, en el aire */
  { const zz = zc - hw - 5.06, xm = (xt0 + xt1) / 2; arco('z', zz - 0.03, xm, 6, 3.2, 8, 0.5); disco('z', zz - 0.04, xm, 15, 1.8, hueco); }
  { const tx0 = xt0 - 6, tx1 = xt0 - 1, tz0 = zc + hw - 4, tz1 = zc + hw + 1, Ht = 41; O.caja(K, tx0, -2, tz0, tx1, Ht, tz1, P0, 2.4, 2.4, true);   /* torre del Gallo */
    for (const y of [Ht * 0.45, Ht - 6.4]) O.caja('sillar', tx0 - 0.15, y, tz0 - 0.15, tx1 + 0.15, y + 0.3, tz1 + 0.15, canto, 1, 1);
    const xm = (tx0 + tx1) / 2, zm = (tz0 + tz1) / 2; arco('z', tz1 + 0.04, xm, Ht - 5.6, 1.6, 3.6, 0.2); arco('z', tz0 - 0.04, xm, Ht - 5.6, 1.6, 3.6, 0.2); arco('x', tx0 - 0.04, zm, Ht - 5.6, 1.6, 3.6, 0.2); arco('x', tx1 + 0.04, zm, Ht - 5.6, 1.6, 3.6, 0.2);
    for (let y = 8; y < Ht - 8; y += 6) O.caja('liso', tx0 + 2.2, y, tz1 - 0.02, tx0 + 2.6, y + 1.1, tz1 + 0.04, hueco);
    const ap = [xm, Ht + 2.6, zm], Q = [[tx0 - 0.4, Ht, tz0 - 0.4], [tx1 + 0.4, Ht, tz0 - 0.4], [tx1 + 0.4, Ht, tz1 + 0.4], [tx0 - 0.4, Ht, tz1 + 0.4]]; for (let i = 0; i < 4; i++) O.tri('teja', Q[i], Q[(i + 1) % 4], ap, teja, 1);
    O.caja('liso', xm - 0.05, ap[1], zm - 0.05, xm + 0.05, ap[1] + 2.2, zm + 0.05, hierro); O.caja('liso', xm - 0.05, ap[1] + 1.4, zm - 0.6, xm + 0.05, ap[1] + 1.5, zm + 0.6, hierro); }
  O.quad('teja', [xt0 - 0.4, Hc - 2.1, zc - hw - 5.4], [xt0 - 0.4, Hc - 2.1, zc + hw + 5.4], [(xt0 + xt1) / 2, Hc + 2, zc + hw + 5.4], [(xt0 + xt1) / 2, Hc + 2, zc - hw - 5.4], teja, 1, 1);
  O.quad('teja', [xt1 + 0.4, Hc - 2.1, zc + hw + 5.4], [xt1 + 0.4, Hc - 2.1, zc - hw - 5.4], [(xt0 + xt1) / 2, Hc + 2, zc - hw - 5.4], [(xt0 + xt1) / 2, Hc + 2, zc + hw + 5.4], teja, 1, 1);
  for (const [rr, hh, kk] of [[15, 14, K], [7.5, 21, K]]) { const n = 16, xc = xn1;   /* girola y ábside alto */
    for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + Math.PI * i / n, a1 = -Math.PI / 2 + Math.PI * (i + 1) / n, p0 = [xc + Math.cos(a0) * rr, zc + Math.sin(a0) * rr], p1 = [xc + Math.cos(a1) * rr, zc + Math.sin(a1) * rr];
      O.quad(kk, [p0[0], -2, p0[1]], [p1[0], -2, p1[1]], [p1[0], hh, p1[1]], [p0[0], hh, p0[1]], P0, 2.4, 2.4);
      O.tri('teja', [xc + Math.cos(a0) * (rr + 0.5), hh - 0.1, zc + Math.sin(a0) * (rr + 0.5)], [xc + Math.cos(a1) * (rr + 0.5), hh - 0.1, zc + Math.sin(a1) * (rr + 0.5)], [xc, hh + rr * 0.3, zc], teja, 1);
      if (rr > 10 && i % 2 === 0) { const am = a0, cx = xc + Math.cos(am) * rr, cz = zc + Math.sin(am) * rr; O.caja(K, cx - 0.8, -2, cz - 0.8, cx + 0.8, hh - 1.5, cz + 0.8, P0, 1.5, 1.5); } } }
  // claustro al norte: cuatro pandas de dos alturas con arquería hacia el patio
  { const cx0 = x0 + 14, cx1 = x0 + 50, cz1 = zc - hw - 1, cz0 = cz1 - 34, hC = 8, f = 6;
    for (const [a, b, c, d] of [[cx0, cz0, cx1, cz0 + f], [cx0, cz1 - f, cx1, cz1], [cx0, cz0, cx0 + f, cz1], [cx1 - f, cz0, cx1, cz1]]) O.caja(K, a, -2, b, c, hC, d, P0, 2.4, 2.4, true);
    for (const [p, q, r, s] of [[[cx0, cz0], [cx1, cz0], [cx1 - f, cz0 + f], [cx0 + f, cz0 + f]], [[cx1, cz1], [cx0, cz1], [cx0 + f, cz1 - f], [cx1 - f, cz1 - f]], [[cx0, cz1], [cx0, cz0], [cx0 + f, cz0 + f], [cx0 + f, cz1 - f]], [[cx1, cz0], [cx1, cz1], [cx1 - f, cz1 - f], [cx1 - f, cz0 + f]]])
      O.quad('teja', [p[0], hC + 1.6, p[1]], [q[0], hC + 1.6, q[1]], [r[0], hC - 0.2, r[1]], [s[0], hC - 0.2, s[1]], teja, 1, 1);
    for (let x = cx0 + f + 1.8; x < cx1 - f - 1; x += 3) { arco('z', cz0 + f + 0.03, x, 0, 2.2, 3.6, 0.25); arco('z', cz1 - f - 0.03, x, 0, 2.2, 3.6, 0.25); }
    for (let z = cz0 + f + 1.8; z < cz1 - f - 1; z += 3) { arco('x', cx0 + f + 0.03, z, 0, 2.2, 3.6, 0.25); arco('x', cx1 - f - 0.03, z, 0, 2.2, 3.6, 0.25); }
    O.quad('liso', [cx0 + f, 0.03, cz1 - f], [cx1 - f, 0.03, cz1 - f], [cx1 - f, 0.03, cz0 + f], [cx0 + f, 0.03, cz0 + f], C(0x7d8c4c)); }
  // fachada de los pies: cuerpo central con portada de arquivoltas, rosetón, contrafuertes con pináculos y balaustrada
  const Hf = 23; O.caja(K, x0, -2, zc - 5, xn0, Hf, zc + 5, P0, 2.4, 2.4, true);
  for (const sg of [-1, 1]) { O.caja(K, x0 - 1.4, -2, zc + sg * 4.2 - 0.8, x0, Hf + 0.5, zc + sg * 4.2 + 0.8, P0, 1.5, 1.5); pinaculo(x0 - 0.7, Hf + 0.5, zc + sg * 4.2, 1.2);
    arco('x', x0 - 0.05, zc + sg * 7.6, 0, 2.4, 5.5, 0.35); arco('x', x0 - 0.05, zc + sg * 7.6, 9, 1.4, 4, 0.25); }   /* portadas y ventanales de los lados */
  for (let k = 0; k < 4; k++) anillo('x', x0 - 0.06 - k * 0.12, zc, 0 + 5.2, 1.6 + k * 0.45, 2.0 + k * 0.45, 'sillar', k % 2 ? canto : C(0xd8ccb4), 18, true);   /* arquivoltas */
  arco('x', x0 - 0.08, zc, 0, 3.2, 5.2 + 1.6, 0); O.caja('sillar', x0 - 0.7, 5.2 + 3.6, zc - 2.6, x0, 5.2 + 4.0, zc + 2.6, canto, 1, 1);
  anillo('x', x0 - 0.06, zc, 15.5, 2.4, 3.0, 'sillar', canto, 20); disco('x', x0 - 0.05, zc, 15.5, 2.4, hueco); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; O.caja('sillar', x0 - 0.1, 15.5 + Math.sin(a) * 1.2 - 0.08, zc + Math.cos(a) * 1.2 - 0.08, x0 - 0.04, 15.5 + Math.sin(a) * 1.2 + 0.08, zc + Math.cos(a) * 1.2 + 0.08, canto, 1, 1); }   /* rosetón */
  O.caja('sillar', x0 - 0.3, Hf, zc - 5, x0 + 1.2, Hf + 0.25, zc + 5, canto, 1, 1); for (let z = zc - 4.6; z <= zc + 4.6; z += 0.55) O.caja('sillar', x0 - 0.2, Hf + 0.25, z - 0.1, x0 + 0.1, Hf + 1.15, z + 0.1, canto, 1, 1); O.caja('sillar', x0 - 0.3, Hf + 1.15, zc - 5, x0 + 0.2, Hf + 1.35, zc + 5, canto, 1, 1);
  for (const z of [zc - 2.5, zc, zc + 2.5]) pinaculo(x0 - 0.05, Hf + 1.35, z, 0.7);
  // las dos torres de los pies, almenadas, con campanas; la del sur algo más alta
  for (const [sg, Ht] of [[-1, 33], [1, 37]]) { const t0 = x0 - 0.5, t1 = x0 + 12, za = sg > 0 ? zc + 5 : zc - hw - 1, zb = sg > 0 ? zc + hw + 1 : zc - 5;
    O.caja(K, t0, -2, za, t1, Ht, zb, P0, 2.4, 2.4, true); O.quad('liso', [t0, Ht - 0.02, zb], [t1, Ht - 0.02, zb], [t1, Ht - 0.02, za], [t0, Ht - 0.02, za], C(0x8f857a));
    for (const y of [Ht * 0.36, Ht * 0.66]) O.caja('sillar', t0 - 0.2, y, za - 0.2, t1 + 0.2, y + 0.4, zb + 0.2, canto, 1.5, 1.5, true);   /* impostas */
    O.caja('sillar', t0 - 0.35, Ht - 0.4, za - 0.35, t1 + 0.35, Ht, zb + 0.35, canto, 1.5, 1.5, true); almenas(t0 - 0.2, za - 0.2, t1 + 0.2, za - 0.2, Ht); almenas(t0 - 0.2, zb + 0.2, t1 + 0.2, zb + 0.2, Ht); almenas(t0 - 0.2, za, t0 - 0.2, zb, Ht); almenas(t1 + 0.2, za, t1 + 0.2, zb, Ht);
    const zm = (za + zb) / 2; for (const u of [-2.4, 2.4]) { arco('x', t0 - 0.05, zm + u, Ht - 6.2, 1.6, 3.6, 0.2); arco('z', (sg > 0 ? zb + 0.05 : za - 0.05), (t0 + t1) / 2 + u, Ht - 6.2, 1.6, 3.6, 0.2);
      O.caja('liso', t0 + 0.6, Ht - 4.4, zm + u - 0.45, t0 + 1.5, Ht - 3.5, zm + u + 0.45, C(0x6b5a3a)); }   /* campanas */
    for (const y of [Ht * 0.2, Ht * 0.5]) O.caja('liso', t0 - 0.05, y, zm - 0.18, t0 + 0.02, y + 1.4, zm + 0.18, hueco);   /* saeteras */
    if (sg < 0) { O.caja(K, t0 + 1, Ht, zm - 1.4, t0 + 2.2, Ht + 4.2, zm + 1.4, P0, 1.5, 1.5); arco('x', t0 + 0.97, zm, Ht + 1.2, 1.2, 2.2, 0.15); O.tri(K, [t0 + 1, Ht + 4.2, zm - 1.4], [t0 + 1, Ht + 4.2, zm + 1.4], [t0 + 1, Ht + 5.4, zm], P0, 1.5); O.tri(K, [t0 + 2.2, Ht + 4.2, zm + 1.4], [t0 + 2.2, Ht + 4.2, zm - 1.4], [t0 + 2.2, Ht + 5.4, zm], P0, 1.5); } }   /* espadaña sobre la torre norte */
  // atrio con verja: pilares de piedra con remate y barrotes de hierro, y la puerta grande frente a la portada
  { const xv = x0 - 11, zv0 = zc - hw - 3, zv1 = zc + hw + 3; O.quad('piedra', [xv, 0.03, zv1], [x0, 0.03, zv1], [x0, 0.03, zv0], [xv, 0.03, zv0], C(0xc4b8a2), 2, 2);
    const tramo = (xa, za, xb, zb) => { const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / 3.2)), ux = (xb - xa) / L, uz = (zb - za) / L;
      for (let i = 0; i <= n; i++) { const x = xa + ux * L * i / n, z = za + uz * L * i / n; O.caja('sillar', x - 0.35, -0.5, z - 0.35, x + 0.35, 2.6, z + 0.35, canto, 1, 1); O.caja('sillar', x - 0.25, 2.6, z - 0.25, x + 0.25, 3.3, z + 0.25, canto, 1, 1); }
      O.caja('sillar', Math.min(xa, xb) - 0.25, -0.5, Math.min(za, zb) - 0.25, Math.max(xa, xb) + 0.25, 0.5, Math.max(za, zb) + 0.25, canto, 1.5, 1.5);
      for (let s = 0.2; s < L; s += 0.16) O.caja('liso', xa + ux * s - 0.02, 0.5, za + uz * s - 0.02, xa + ux * s + 0.02, 2.4, za + uz * s + 0.02, hierro);
      O.caja('liso', Math.min(xa, xb) - 0.03, 2.3, Math.min(za, zb) - 0.03, Math.max(xa, xb) + 0.03, 2.38, Math.max(za, zb) + 0.03, hierro); };
    tramo(xv, zv0, xv, zc - 2.5); tramo(xv, zc + 2.5, xv, zv1); tramo(xv, zv0, x0, zv0); tramo(xv, zv1, x0, zv1);
    for (const z of [zc - 2.5, zc + 2.5]) { O.caja('sillar', xv - 0.5, -0.5, z - 0.5, xv + 0.5, 4.2, z + 0.5, canto, 1, 1); pinaculo(xv, 4.2, z, 0.9); }
    for (let i = 0; i < 12; i++) { const a = Math.PI * i / 12, b = Math.PI * (i + 1) / 12; O.caja('liso', xv - 0.04, 4.2 + Math.sin(a) * 1.8, zc + Math.cos(a) * 2.2 - 0.04, xv + 0.04, 4.28 + Math.sin(a) * 1.8, zc + Math.cos(a) * 2.2 + 0.04, hierro); } }   /* arco de forja sobre la puerta */
  return { partes: O.cerrar(mats), tipo: 'catedral' }; }
function grupoSingular(M){ const G = new THREE.Group(); for (const p of M.partes) { const me = new THREE.Mesh(p.geo, p.mat); me.castShadow = me.receiveShadow = calidad().sombra; G.add(me); } return G; }
const $ = id => document.getElementById(id);
function estacionElegida(){ let v = 'auto'; try { v = ($('estacion3d') && $('estacion3d').value) || localStorage.getItem('simulador-estacion') || 'auto'; } catch(e) {}
  if (v === 'azar') v = window.__estAzar || (window.__estAzar = ['primavera', 'verano', 'otoño', 'invierno'][Math.floor(Math.random() * 4)]);   /* R19: al azar, una por salida */
  if (v !== 'auto') return v; const D = new Date(), md = (D.getMonth() + 1) * 100 + D.getDate(); return md >= 1221 || md < 320 ? 'invierno' : md < 621 ? 'primavera' : md < 923 ? 'verano' : 'otoño'; }
function obraEdif(){ const B = {}, get = k => B[k] || (B[k] = { P: [], N: [], C: [], U: [] });
  const quad = (k, a, b, c, d, col, su = 1, sv = 1) => {   /* a-b abajo, c-d arriba; su/sv: metros por repetición de la textura */
    const o = get(k), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const lu = Math.hypot(ux, uy, uz) / su, lv = Math.hypot(vx, vy, vz) / sv, uv = [[0, 0], [lu, 0], [lu, lv], [0, lv]], V = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) { o.P.push(...V[i]); o.N.push(nx, ny, nz); o.C.push(col.r, col.g, col.b); o.U.push(uv[i][0], uv[i][1]); } };
  const tri = (k, a, b, c, col, su = 1) => { const o = get(k), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const ex = [ux, uy, uz], el = Math.hypot(...ex) || 1, e = ex.map(x => x / el), pr = q => [((q[0] - a[0]) * e[0] + (q[1] - a[1]) * e[1] + (q[2] - a[2]) * e[2]) / su, (q[1] - a[1]) / su];
    for (const q of [a, b, c]) { o.P.push(...q); o.N.push(nx, ny, nz); o.C.push(col.r, col.g, col.b); o.U.push(...pr(q)); } };
  /* caja alineada con los ejes; caras exteriores (el orden a,b,c,d va contra reloj visto desde fuera) */
  const caja = (k, x0, y0, z0, x1, y1, z1, col, su = 1, sv = 1, sinTapa) => {
    quad(k, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, su, sv); quad(k, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, su, sv);
    quad(k, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, su, sv); quad(k, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, su, sv);
    if (!sinTapa) quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, su, su); };
  const cerrar = mats => Object.entries(B).map(([k, o]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.U, 2)); g.computeBoundingSphere(); return { geo: g, mat: mats[k] || (k === 'azotea' ? matAzotea() : k === 'sillar' ? matSillar() : mats.liso) }; });
  return { quad, tri, caja, cerrar }; }
function matsCasa(){ if (TEX_EDIF._mc) return TEX_EDIF._mc; const base = matsEdif();
  const ruido = (g, w, h, n, a) => { for (let k = 0; k < n; k++) { const v = Math.random() < 0.5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (Math.random() * a) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } };
  const revoco = texEdif('revoco', 128, 128, (g, w, h) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); ruido(g, w, h, 1600, 0.07);
    const gr = g.createLinearGradient(0, h, 0, h - 26); gr.addColorStop(0, 'rgba(110,95,75,0.22)'); gr.addColorStop(1, 'rgba(110,95,75,0)'); g.fillStyle = gr; g.fillRect(0, h - 26, w, 26); });
  const piedra = texEdif('piedra', 256, 128, (g, w, h) => { g.fillStyle = '#6d6a64'; g.fillRect(0, 0, w, h); let y = 0;
    while (y < h) { const rh = 18 + Math.random() * 16; let x = -Math.random() * 30; while (x < w) { const rw = 26 + Math.random() * 40, v = 150 + Math.random() * 70 | 0, t = Math.random() * 14 - 7;
        g.fillStyle = 'rgb(' + (v + t | 0) + ',' + v + ',' + (v - 8 | 0) + ')'; const rr = 4; g.beginPath(); g.roundRect ? g.roundRect(x + 1.5, y + 1.5, rw - 3, rh - 3, rr) : g.rect(x + 1.5, y + 1.5, rw - 3, rh - 3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 3, y + 2.5, rw - 7, 2); x += rw; } y += rh; } ruido(g, w, h, 1500, 0.12); });
  const ladrillo = texEdif('ladrillo', 128, 128, (g, w, h) => { g.fillStyle = '#d9d0c0'; g.fillRect(0, 0, w, h); const fh = 128 / 13;
    for (let r = 0; r < 13; r++) for (let c = -1; c < 5; c++) { const x = c * 32 + (r % 2) * 16, v = Math.random() * 30 - 15; g.fillStyle = 'rgb(' + (196 + v | 0) + ',' + (104 + v * 0.7 | 0) + ',' + (70 + v * 0.5 | 0) + ')'; g.fillRect(x + 1.5, r * fh + 1.3, 29, fh - 2.2); }
    ruido(g, w, h, 700, 0.08); });
  const teja = texEdif('teja', 128, 128, (g, w, h) => { g.fillStyle = '#5a2e1e'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = c * 21.3, y = r * 42.7, v = Math.random() * 24 - 12;
      const gr = g.createLinearGradient(x, 0, x + 21.3, 0); gr.addColorStop(0, 'rgb(' + (120 + v | 0) + ',58,38)'); gr.addColorStop(0.45, 'rgb(' + (215 + v | 0) + ',' + (120 + v | 0) + ',82)'); gr.addColorStop(1, 'rgb(' + (110 + v | 0) + ',52,34)');
      g.fillStyle = gr; g.fillRect(x + 1, y, 19.3, 41); g.fillStyle = 'rgba(40,20,10,0.55)'; g.fillRect(x + 1, y + 38, 19.3, 4); } ruido(g, w, h, 600, 0.12); });
  // ventana (la textura ocupa toda la ventana): marco, dos hojas de cristal y persiana a medio bajar; el blanco se tiñe con el color de la carpintería
  const ventana = texEdif('ventana', 128, 160, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 40, 0, h); gr.addColorStop(0, '#8fa6b6'); gr.addColorStop(0.5, '#2f3f4a'); gr.addColorStop(1, '#1d262d'); g.fillStyle = gr; g.fillRect(12, 44, 48, h - 56); g.fillRect(68, 44, 48, h - 56);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(16, 50, 10, h - 70); g.fillRect(72, 50, 10, h - 70);
    for (let y = 8; y < 44; y += 5) { g.fillStyle = '#e8e8e8'; g.fillRect(8, y, w - 16, 3); g.fillStyle = '#bdbdbd'; g.fillRect(8, y + 3, w - 16, 2); }
    g.fillStyle = '#d0d0d0'; g.fillRect(0, h - 8, w, 8); });
  const puerta = texEdif('puerta', 64, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let x = 4; x < w; x += 10) { g.fillStyle = '#d6d6d6'; g.fillRect(x, 4, 2, h - 4); }
    g.strokeStyle = '#b5b5b5'; g.lineWidth = 3; g.strokeRect(10, 12, w - 20, 44); g.strokeRect(10, 66, w - 20, 54); g.fillStyle = '#7a7a7a'; g.fillRect(w - 14, 64, 4, 10); });
  // escaparate de bajo comercial: luna con interior insinuado y toldo encima (el toldo se pinta aparte)
  /* v277 (Carlos: «esos escaparates son todos iguales»): cuatro escaparates distintos (luna con género de colores, cristalera con puerta en el centro, cierre metálico a medio bajar, café con letrero y mesas) */
  const pintaEsc = (k) => (g, w, h) => { let a = 977 * (k + 1); const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const fondo = [['#5e7383', '#2a3036'], ['#6f7d6a', '#2c3329'], ['#7b6a5e', '#33291f'], ['#5c6178', '#23263a']][k], gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, fondo[0]); gr.addColorStop(1, fondo[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const luz = g.createLinearGradient(0, 0, w, h); luz.addColorStop(0, 'rgba(255,255,255,0.18)'); luz.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = luz; g.fillRect(0, 0, w, h);   /* reflejo */
    if (k === 0) { for (let n = 0; n < 34; n++) { g.fillStyle = 'hsla(' + (R() * 360 | 0) + ',50%,' + (40 + R() * 30 | 0) + '%,0.55)'; g.fillRect(R() * w, 55 + R() * 55, 6 + R() * 18, 6 + R() * 18); } g.fillStyle = '#2b2f33'; for (const x of [0, 126, 252]) g.fillRect(x, 0, 4, h); }
    else if (k === 1) { for (let n = 0; n < 6; n++) { g.fillStyle = 'hsla(' + (20 + R() * 40 | 0) + ',35%,' + (55 + R() * 20 | 0) + '%,0.6)'; g.fillRect(14 + n * 40, 70 + R() * 20, 22, 40); } g.fillStyle = '#c8c3b8'; g.fillRect(100, 20, 56, h - 30); g.fillStyle = '#2b2f33'; g.fillRect(126, 20, 3, h - 30); g.fillStyle = '#d9b44a'; g.fillRect(118, 70, 3, 14); g.fillRect(134, 70, 3, 14); g.fillStyle = '#2b2f33'; for (const x of [0, 96, 156, 252]) g.fillRect(x, 0, 4, h); }
    else if (k === 2) { for (let n = 0; n < 30; n++) { g.fillStyle = 'hsla(' + (R() * 360 | 0) + ',40%,50%,0.5)'; g.fillRect(R() * w, 80 + R() * 35, 8 + R() * 14, 8 + R() * 12); } g.fillStyle = '#8d9196'; g.fillRect(0, 0, w, 62); g.fillStyle = '#6f7378'; for (let y = 4; y < 62; y += 6) g.fillRect(0, y, w, 2); g.fillStyle = '#2b2f33'; g.fillRect(0, 60, w, 3); }
    else { g.fillStyle = 'rgba(255,214,140,0.35)'; g.fillRect(0, 30, w, h - 30); g.fillStyle = '#3a2a20'; for (const x of [30, 110, 190]) { g.fillRect(x, 92, 44, 5); g.fillRect(x + 20, 97, 4, 22); } g.fillStyle = '#7a1f1f'; g.fillRect(20, 6, 216, 22); g.fillStyle = '#f1e6cc'; for (let x = 34; x < 220; x += 14) g.fillRect(x, 12, 8, 10); g.fillStyle = '#2b2f33'; for (const x of [0, 252]) g.fillRect(x, 0, 4, h); }
    g.fillStyle = '#2b2f33'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 10, w, 10); };
  const escap = texEdif('escaparate', 256, 128, pintaEsc(0)), escap2 = texEdif('escaparate2', 256, 128, pintaEsc(1)), escap3 = texEdif('escaparate3', 256, 128, pintaEsc(2)), escap4 = texEdif('escaparate4', 256, 128, pintaEsc(3));
  /* v295 (Carlos: «los bloques tienen ventanales que repiten el mismo dibujo, faltan puertas, alguna decoración»): ventanas distintas (persiana a medias, casi cerrada, cortinas, luz dentro),
     balconera con barandilla, y un portal de madera de dos hojas con montante */
  const pintaV = k => (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); let a = 31 * (k + 3); const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const vid = g.createLinearGradient(0, 40, 0, h); if (k === 4) { vid.addColorStop(0, '#f6d58e'); vid.addColorStop(1, '#a8743a'); } else { vid.addColorStop(0, '#8fa6b6'); vid.addColorStop(0.5, '#2f3f4a'); vid.addColorStop(1, '#1d262d'); }
    g.fillStyle = vid; g.fillRect(12, 44, 48, h - 56); g.fillRect(68, 44, 48, h - 56);
    if (k === 3) { for (const x0 of [12, 68]) { g.fillStyle = 'rgba(236,226,206,0.92)'; g.fillRect(x0, 44, 48, h - 56); g.fillStyle = 'rgba(160,140,110,0.35)'; for (let x = x0 + 4; x < x0 + 48; x += 7) g.fillRect(x, 44, 2, h - 56); } }
    if (k === 4) { g.fillStyle = 'rgba(255,240,200,0.9)'; g.beginPath(); g.arc(40, 60, 6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(16, 50, 10, h - 70); g.fillRect(72, 50, 10, h - 70);
    const baja = k === 1 ? 0.55 : k === 2 ? 0.9 : 0, yP = 44 + (h - 56) * baja;   /* persiana bajada hasta yP */
    for (let y = 8; y < yP; y += 5) { g.fillStyle = k === 2 ? '#d9cdb4' : '#e8e8e8'; g.fillRect(8, y, w - 16, 3); g.fillStyle = '#bdbdbd'; g.fillRect(8, y + 3, w - 16, 2); }
    g.fillStyle = '#d0d0d0'; g.fillRect(0, h - 8, w, 8); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(4, h - 12, w - 8, 4);   /* alféizar con su sombra */ };
  const ventana2 = texEdif('ventana2', 128, 160, pintaV(1)), ventana3 = texEdif('ventana3', 128, 160, pintaV(2)), ventana4 = texEdif('ventana4', 128, 160, pintaV(3)), ventana5 = texEdif('ventana5', 128, 160, pintaV(4));
  const balcon = texEdif('balcon', 128, 256, pintaV(0));
  const baranda = texEdif('baranda', 128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#262626'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); for (let x = 2; x < w; x += 8) g.fillRect(x, 0, 3, h); });
  const puerta2 = texEdif('puerta2', 128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#9cb2c0'; g.fillRect(10, 8, w - 20, 46); g.fillStyle = '#ffffff'; for (let x = 10; x < w - 10; x += 18) g.fillRect(x, 8, 3, 46);
    g.fillStyle = '#d8d8d8'; g.fillRect(8, 60, w - 16, 4); g.fillStyle = '#e9e9e9'; g.fillRect(w / 2 - 2, 64, 4, h - 64); g.strokeStyle = '#a9a9a9'; g.lineWidth = 4; for (const x0 of [14, w / 2 + 6]) { g.strokeRect(x0, 76, w / 2 - 20, 70); g.strokeRect(x0, 158, w / 2 - 20, 86); }
    g.fillStyle = '#c9a646'; g.fillRect(w / 2 - 10, 150, 5, 12); g.fillRect(w / 2 + 5, 150, 5, 12); });
  const M = o => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, o)), PO = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  return TEX_EDIF._mc = Object.assign({}, base, { ventana2: M(Object.assign({ map: ventana2 }, PO)), ventana3: M(Object.assign({ map: ventana3 }, PO)), ventana4: M(Object.assign({ map: ventana4 }, PO)), ventana5: M(Object.assign({ map: ventana5 }, PO)),
    balcon: M(Object.assign({ map: balcon }, PO)), baranda: new THREE.MeshLambertMaterial({ map: baranda, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), puerta2: M(Object.assign({ map: puerta2 }, PO)), revoco: M({ map: revoco }), piedra: M({ map: piedra }), ladrillo: M({ map: ladrillo }), teja: M({ map: teja }), ventana: M({ map: ventana, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), puerta: M({ map: puerta, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), escaparate: M({ map: escap, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), escaparate2: M({ map: escap2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), escaparate3: M({ map: escap3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), escaparate4: M({ map: escap4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) }); }
function matSillar(){ if (TEX_EDIF._sill) return TEX_EDIF._sill;   /* sillería dorada de arenisca: bloques de 0,8 × 0,4 m con juntas claras (la textura son 2,4 × 2,4 m) */
  const t = texEdif('sillarDorado', 192, 192, (g, w, h) => { let a = 2024; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.fillStyle = '#d9c7a4'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) for (let x = -(r % 2) * 32 - 64; x < w + 64; x += 64) for (const dx of [0]) { const v = R() * 34 - 17; g.fillStyle = 'rgb(' + (214 + v | 0) + ',' + (176 + v | 0) + ',' + (118 + v * 0.8 | 0) + ')'; g.fillRect(x + 1.5, r * 32 + 1.5, 61, 29); }
    for (let k = 0; k < 2600; k++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (R() * 0.09) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(90,70,45,' + (R() * 0.12) + ')'; g.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 14); } });
  return TEX_EDIF._sill = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
function matsPueblo(){ if (TEX_EDIF._mpu) return TEX_EDIF._mpu; const base = matsCasa();
  const R0 = s => { let a = s; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
  // teja vieja: la misma teja árabe, más parda, con manchas oscuras y líquenes amarillentos
  const tejaV = texEdif('tejaVieja', 128, 128, (g, w, h) => { const R = R0(777); g.fillStyle = '#4a2a1c'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = c * 21.3, y = r * 42.7, v = R() * 30 - 15;
      const gr = g.createLinearGradient(x, 0, x + 21.3, 0); gr.addColorStop(0, 'rgb(' + (105 + v | 0) + ',62,44)'); gr.addColorStop(0.45, 'rgb(' + (178 + v | 0) + ',' + (112 + v | 0) + ',' + (84 + v * 0.5 | 0) + ')'); gr.addColorStop(1, 'rgb(' + (96 + v | 0) + ',56,40)');
      g.fillStyle = gr; g.fillRect(x + 1, y, 19.3, 41); g.fillStyle = 'rgba(35,22,14,0.6)'; g.fillRect(x + 1, y + 38, 19.3, 4); }
    for (let k = 0; k < 90; k++) { g.fillStyle = 'rgba(40,32,26,' + (0.08 + R() * 0.22) + ')'; g.beginPath(); g.ellipse(R() * w, R() * h, 2 + R() * 9, 2 + R() * 6, R() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 55; k++) { g.fillStyle = 'rgba(' + (150 + R() * 60 | 0) + ',' + (150 + R() * 40 | 0) + ',70,' + (0.18 + R() * 0.3) + ')'; g.beginPath(); g.arc(R() * w, R() * h, 0.8 + R() * 2.5, 0, 7); g.fill(); } });
  // adobe con verdugadas de ladrillo (la textura son 2 m × 2 m): bloques de barro y dos hiladas de ladrillo cada metro
  const adobe = texEdif('adobe', 128, 128, (g, w, h) => { const R = R0(4321); g.fillStyle = '#b9a07c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) { for (let r = 0; r < 4; r++) for (let x = -(r % 2) * 14; x < w; x += 28) { const v = R() * 26 - 13; g.fillStyle = 'rgb(' + (198 + v | 0) + ',' + (176 + v | 0) + ',' + (140 + v | 0) + ')'; g.fillRect(x + 1, y + r * 13.5 + 1, 26, 11.5); }
      for (let r = 0; r < 2; r++) for (let x = -(r % 2) * 7; x < w; x += 14) { const v = R() * 24 - 12; g.fillStyle = 'rgb(' + (176 + v | 0) + ',' + (124 + v | 0) + ',' + (92 + v | 0) + ')'; g.fillRect(x + 0.8, y + 54 + r * 5 + 0.5, 12.4, 4); } }
    for (let k = 0; k < 1800; k++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (R() * 0.08) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } });
  // revoco viejo: calvas donde se ha caído el revoco y asoma la piedra (transparente, encima de la pared)
  const desc = texEdif('desconchado', 256, 256, (g, w, h) => { const R = R0(99); g.clearRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) { const cx = 20 + R() * (w - 40), cy = 60 + R() * (h - 90), rr = 8 + R() * 14; g.save(); g.beginPath();
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, q = rr * (0.55 + R() * 0.6); g.lineTo(cx + Math.cos(a) * q * 1.4, cy + Math.sin(a) * q); } g.closePath();
      g.fillStyle = '#9e927f'; g.fill(); g.clip(); for (let y = cy - rr; y < cy + rr; y += 9) for (let x = cx - rr * 1.5; x < cx + rr * 1.5; x += 12 + R() * 6) { const v = 150 + R() * 60 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 22) + ')'; g.beginPath(); g.ellipse(x, y + R() * 3, 5 + R() * 3, 3.5 + R() * 1.5, 0, 0, 7); g.fill(); }
      g.restore(); g.strokeStyle = 'rgba(90,80,66,0.5)'; g.lineWidth = 1.5; g.stroke(); }
    const gb = g.createLinearGradient(0, h, 0, h - 50); gb.addColorStop(0, 'rgba(90,78,60,0.4)'); gb.addColorStop(1, 'rgba(90,78,60,0)'); g.fillStyle = gb; g.fillRect(0, h - 50, w, 50); });
  // humedad y polvo al pie de la pared (transparente)
  const hum = texEdif('humedad', 128, 256, (g, w, h) => { const R = R0(55); g.clearRect(0, 0, w, h); const gb = g.createLinearGradient(0, h, 0, h - 70); gb.addColorStop(0, 'rgba(80,70,56,0.42)'); gb.addColorStop(1, 'rgba(80,70,56,0)'); g.fillStyle = gb; g.fillRect(0, h - 70, w, 70);
    for (let k = 0; k < 14; k++) { const x = R() * w, L = 15 + R() * 50, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(70,64,58,' + (0.1 + R() * 0.15) + ')'); gr.addColorStop(1, 'rgba(70,64,58,0)'); g.fillStyle = gr; g.fillRect(x, 0, 1 + R() * 3, L); } });
  const M = o => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, o)), T = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
  return TEX_EDIF._mpu = Object.assign({}, base, { tejaV: M({ map: tejaV }), adobe: M({ map: adobe }), mampuesto: matMampuesto(), desconchado: M(Object.assign({ map: desc }, T)), humedad: M(Object.assign({ map: hum }, T)) }); }
function matSillarRojo(){ if (TEX_EDIF._sillR) return TEX_EDIF._sillR;   /* sillería dorada con sillares rojizos sueltos y en manchas, como en las fotos */
  const t = texEdif('sillarRojo', 192, 192, (g, w, h) => { let a = 1966; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.fillStyle = '#d6bfa6'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) for (let x = -(r % 2) * 32 - 64; x < w + 64; x += 64) { const v = R() * 30 - 15, rojo = R() < 0.24;
      g.fillStyle = rojo ? 'rgb(' + (196 + v | 0) + ',' + (128 + v | 0) + ',' + (104 + v | 0) + ')' : 'rgb(' + (216 + v | 0) + ',' + (186 + v | 0) + ',' + (146 + v * 0.8 | 0) + ')'; g.fillRect(x + 1.5, r * 32 + 1.5, 61, 29); }
    for (let k = 0; k < 2600; k++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (R() * 0.09) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } });
  return TEX_EDIF._sillR = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
const calidad = () => CALIDADES[$('calidad3d') && $('calidad3d').value] || CALIDADES.media;
function matAzotea(){ if (TEX_EDIF._azo) return TEX_EDIF._azo;   /* v340: azotea a la catalana: baldosín de 20 cm con juntas, cuarterones de dilatación cada 3 m, sumideros y manchas de agua */
  const t = texEdif('azotea', 256, 256, (g, w, h) => { let a = 777; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.fillStyle = '#8f8a82'; g.fillRect(0, 0, w, h);
    const n = 15, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 236 + (R() * 22 - 11); g.fillStyle = 'rgb(' + (v | 0) + ',' + (v - 3 | 0) + ',' + (v - 8 | 0) + ')'; g.fillRect(i * s + 0.8, j * s + 0.8, s - 1.6, s - 1.6); }
    g.fillStyle = '#6e6a63'; g.fillRect(0, 0, w, 2.2); g.fillRect(0, 0, 2.2, h);   /* junta de dilatación en el borde de cada cuarterón */
    for (let k = 0; k < 9; k++) { const gr = g.createRadialGradient(R() * w, R() * h, 2, R() * w, R() * h, 30 + R() * 60); gr.addColorStop(0, 'rgba(70,64,54,0.16)'); gr.addColorStop(1, 'rgba(70,64,54,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    for (let k = 0; k < 2400; k++) { const v = R() < 0.5 ? 40 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (R() * 0.08) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    g.fillStyle = '#3c3a36'; g.beginPath(); g.arc(w * 0.5, h * 0.5, 4, 0, 6.283); g.fill(); });
  return TEX_EDIF._azo = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }); }
const TEX_EDIF = {};
function matsEdif(){ if (TEX_EDIF._mats) return TEX_EDIF._mats;
  // chapa grecada: una greca cada 25 cm (la textura es 1 m), con luz y sombra en los pliegues y algo de suciedad abajo
  const chapa = texEdif('chapa', 128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const x = i * 32; g.fillStyle = '#c9c9c9'; g.fillRect(x, 0, 4, h); g.fillStyle = '#9a9a9a'; g.fillRect(x + 4, 0, 3, h); g.fillStyle = '#f4f4f4'; g.fillRect(x + 7, 0, 10, h); g.fillStyle = '#dedede'; g.fillRect(x + 17, 0, 4, h); }
    for (let k = 0; k < 220; k++) { g.fillStyle = 'rgba(80,70,60,' + (Math.random() * 0.05) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 2 + Math.random() * 9); } });
  // portón seccional: paneles horizontales de 50 cm con una acanaladura fina
  const porton = texEdif('porton', 64, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = '#8c8c8c'; g.fillRect(0, y, w, 3); g.fillStyle = '#e6e6e6'; g.fillRect(0, y + 3, w, 2); for (let yy = y + 10; yy < y + 30; yy += 6) { g.fillStyle = '#d4d4d4'; g.fillRect(0, yy, w, 1); } } });
  // cristal de oficina: reflejo del cielo en degradado y montantes cada 1,5 m (la textura es 3 m × 3 m)
  const cristal = texEdif('cristal', 128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fb8c9'); gr.addColorStop(0.55, '#3d5566'); gr.addColorStop(1, '#22313b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(46, 0); g.lineTo(20, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#2b2f33'; for (const x of [0, 63]) g.fillRect(x, 0, 4, h); g.fillRect(0, 0, w, 4); g.fillRect(0, 62, w, 4); });
  // hormigón del zócalo: gris con poros y juntas cada 2 m
  const horm = texEdif('horm', 128, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 2, h); g.fillRect(64, 0, 2, h); });
  const M = o => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, o));
  return TEX_EDIF._mats = { chapa: M({ map: chapa }), porton: M({ map: porton, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cristal: M({ map: cristal, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), horm: M({ map: horm }), liso: M({}) }; }
function texEdif(clave, w, h, pinta){ if (TEX_EDIF[clave]) return TEX_EDIF[clave]; const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return TEX_EDIF[clave] = t; }
function matMampuesto(){ if (TEX_EDIF._mamp) return TEX_EDIF._mamp;   /* piedra irregular redondeada con juntas claras (la textura son 2,5 m) */
  const t = texEdif('mampuesto', 256, 256, (g, w, h) => { g.fillStyle = '#e4ddd0'; g.fillRect(0, 0, w, h); let a = 4242; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const cols = ['#b9a58a', '#c8b89c', '#9d958a', '#a98c6c', '#d3c3a5', '#8f877c', '#bfa27c', '#cfc9bd'];
    for (let y = 0; y < h + 20; y += 22) for (let x = -10 - R() * 20; x < w + 20; x += 24 + R() * 14) { const rw = 11 + R() * 9, rh = 8 + R() * 5;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.beginPath(); g.ellipse(x + dx, y + dy + R() * 6, rw, rh, R() * 0.6 - 0.3, 0, Math.PI * 2); g.fill(); } }
    for (let k = 0; k < 2500; k++) { const v = Math.random() < 0.5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (Math.random() * 0.08) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
  return TEX_EDIF._mamp = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
const CALIDADES = {
  alta:  { arb: 1,    edif: 1,    lejos: 5200, sombra: true,  px: 2,   fps: 60 },
  media: { arb: 0.5,  edif: 0.45, lejos: 2600, sombra: false, px: 1,   fps: 30 },
  baja:  { arb: 0.25, edif: 0.2,  lejos: 1500, sombra: false, px: 0.8, fps: 30 }
};
