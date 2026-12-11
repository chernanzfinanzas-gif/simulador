/* 6-dic (Carlos: «en Ventosilla falta mi casa y la iglesia, que están modelizadas»): la iglesia de San Bartolomé de Ventosilla, copiada tal cual del simulador viejo (index limpia) con lo que usa por dentro. */
function geoIglesiaSB(){
  const C = h => new THREE.Color(h), O = obraEdif(), mats = matsCasa(), B0 = C(0xffffff);
  const mamp = C(0xd3c6ad), sillar = C(0xe9d6ad), revoco = C(0xe8c9a0), teja = C(0xb39a8a), hueco = C(0x2a2520), bronce = C(0x6b5a3a);
  const L1 = 12, L2 = 9, W = 13, H = 5.2, x0 = -(L1 + L2) / 2, xm = x0 + L1, x1 = xm + L2, z0 = -W / 2, z1 = W / 2, pend = 0.32, yR = H + W / 2 * pend;
  // nave: mitad de los pies de mampostería, cabecera revocada en ocre; tejado corrido a dos aguas
  cuerpoCasa(O, null, x0, z0, xm, z1, H, { pared: 'piedra', col: mamp, su: 2.4, tejado: 'dos', teja, pend, vuelo: 0.35, alero: C(0xcfc3ae) });
  cuerpoCasa(O, null, xm, z0, x1, z1, H, { pared: 'revoco', col: revoco, su: 1.5, zoc: { k: 'piedra', h: 1.2, col: mamp, su: 2 }, tejado: 'dos', teja, pend, vuelo: 0.35, alero: C(0xcfc3ae) });
  for (const z of [z1, z0]) for (let y = 0, k = 0; y < H - 0.2; y += 0.5, k++) { const a = k % 2 ? 0.7 : 0.45, s = z > 0 ? 1 : -1;   /* esquinal de sillares donde cambia la fábrica */
    O.caja('piedra', xm - 0.05, y, z - (s > 0 ? 0.06 : -0.06) - (s > 0 ? 0 : 0), xm + a, y + 0.48, z + s * 0.12, sillar, 1, 1); }
  O.caja('liso', xm - 0.2, H - 0.15, z1 + 0.3, x1 + 0.3, H - 0.02, z1 + 0.42, C(0xb9bcbf));   /* canalón de la cabecera, como en la foto */
  // ventanucos
  for (const [x, y] of [[x0 + 3.6, 4.2], [xm + 2.2, 4.6], [x1 - 1.6, 4.6]]) O.quad('liso', [x - 0.25, y, z1 + 0.03], [x + 0.25, y, z1 + 0.03], [x + 0.25, y + 0.75, z1 + 0.03], [x - 0.25, y + 0.75, z1 + 0.03], hueco);
  // puerta de arco de medio punto con dovelas en el centro de la fachada de los pies, ventanuco encima, bancos corridos de piedra y crucero delante
  { const zc = 0, w = 1.35, hj = 2.25, r = w / 2, n = 8, x = x0 - 0.13;   /* la cara oeste mira a -x: el orden de los vértices va de +z a -z */
    O.quad('liso', [x, 0, zc + r], [x, 0, zc - r], [x, hj, zc - r], [x, hj, zc + r], hueco);
    for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n; O.tri('liso', [x, hj, zc], [x, hj + r * Math.sin(b), zc + r * Math.cos(b)], [x, hj + r * Math.sin(a), zc + r * Math.cos(a)], hueco);
      const R = r + 0.4, p = [zc + R * Math.cos(a), hj + R * Math.sin(a)], q = [zc + R * Math.cos(b), hj + R * Math.sin(b)], p2 = [zc + r * Math.cos(a), hj + r * Math.sin(a)], q2 = [zc + r * Math.cos(b), hj + r * Math.sin(b)];
      O.quad('piedra', [x - 0.05, p2[1], p2[0]], [x - 0.05, q2[1], q2[0]], [x - 0.05, q[1], q[0]], [x - 0.05, p[1], p[0]], sillar, 1, 1); }
    for (const sg of [-1, 1]) O.caja('piedra', x - 0.1, 0, sg > 0 ? zc + r : zc - r - 0.4, x + 0.02, hj, sg > 0 ? zc + r + 0.4 : zc - r, sillar, 1, 1);
    O.quad('liso', [x - 0.02, 5.0, 0.35], [x - 0.02, 5.0, -0.35], [x - 0.02, 5.9, -0.35], [x - 0.02, 5.9, 0.35], hueco);   /* ventanuco */
    for (const [za, zb] of [[-W / 2 + 0.3, -r - 1.0], [r + 1.0, W / 2 - 0.3]]) { O.caja('piedra', x - 0.6, 0, za, x, 0.46, zb, sillar, 1, 1); O.caja('liso', x - 0.65, 0.46, za, x, 0.53, zb, C(0xe3dccd)); }
    const cx = x - 6, cz = -3.2; O.caja('piedra', cx - 0.6, -4, cz - 0.6, cx + 0.6, 0.45, cz + 0.6, sillar, 1, 1);   /* 6-dic (Carlos: «has dejado la cruz flotando»): la grada del crucero baja hasta el suelo */ O.caja('piedra', cx - 0.13, 0.45, cz - 0.13, cx + 0.13, 2.6, cz + 0.13, sillar, 1, 1); O.caja('piedra', cx - 0.12, 2.0, cz - 0.45, cx + 0.12, 2.22, cz + 0.45, sillar, 1, 1); }   /* crucero */
  // espadaña sobre el hastial de los pies: dos troneras de medio punto con su campana, cornisa, frontón y remates de cruz y bolas
  { const e = 1.3, xa = x0 - 0.12, xb = xa + e, wE = 5.4, za = -wE / 2, zb = wE / 2, yA = yR + 1.0, yC = yA + 3.4, yF = yC + 1.5;
    O.caja('piedra', xa, -0.6, za, xb, yC, zb, mamp, 2.4, 2.4);
    for (let y = yA - 0.5, k = 0; y < yC; y += 0.5, k++) for (const z of [za, zb]) { const a = k % 2 ? 0.7 : 0.45, s = z > 0 ? -1 : 1; O.caja('piedra', xa - 0.04, y, Math.min(z, z + s * a), xb + 0.04, y + 0.48, Math.max(z, z + s * a), sillar, 1, 1); }
    O.caja('piedra', xa - 0.15, yA - 0.15, za - 0.15, xb + 0.15, yA, zb + 0.15, sillar, 1, 1); O.caja('piedra', xa - 0.2, yC, za - 0.2, xb + 0.2, yC + 0.25, zb + 0.2, sillar, 1, 1);
    for (const zc of [-1.15, 1.15]) { const r = 0.55, h0 = yA + 0.35, h1 = yA + 2.1;
      for (const x of [xa - 0.02, xb + 0.02]) { const f = x < xa ? -1 : 1; O.quad('liso', [x, h0, zc - r * f], [x, h0, zc + r * f], [x, h1, zc + r * f], [x, h1, zc - r * f], hueco);
        for (let i = 0; i < 8; i++) { const a = Math.PI * i / 8, b = Math.PI * (i + 1) / 8; O.tri('liso', [x, h1, zc], [x, h1 + r * Math.sin(a), zc - f * r * Math.cos(a)], [x, h1 + r * Math.sin(b), zc - f * r * Math.cos(b)], hueco); } }
      O.caja('liso', xa + 0.35, h1 - 0.9, zc - 0.32, xb - 0.35, h1 - 0.1, zc + 0.32, bronce); O.caja('liso', xa + 0.5, h1 - 0.1, zc - 0.04, xb - 0.5, h1 + 0.4, zc + 0.04, C(0x3a3328)); }
    O.tri('piedra', [xa, yC + 0.25, zb], [xa, yC + 0.25, za], [xa, yF, 0], mamp, 2.4); O.tri('piedra', [xb, yC + 0.25, za], [xb, yC + 0.25, zb], [xb, yF, 0], mamp, 2.4);
    for (const s of [-1, 1]) O.quad('liso', [xa - 0.15, yC + 0.25, s * (wE / 2 + 0.2)], [xb + 0.15, yC + 0.25, s * (wE / 2 + 0.2)], [xb + 0.15, yF + 0.15, 0], [xa - 0.15, yF + 0.15, 0], sillar);
    { const r = 0.28, y0 = yC + 0.45, x = xa - 0.02; O.quad('liso', [x, y0, r], [x, y0, -r], [x, y0 + 0.4, -r], [x, y0 + 0.4, r], hueco); for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, b = Math.PI * (i + 1) / 6; O.tri('liso', [x, y0 + 0.4, 0], [x, y0 + 0.4 + r * Math.sin(b), r * Math.cos(b)], [x, y0 + 0.4 + r * Math.sin(a), r * Math.cos(a)], hueco); } }
    const xc = (xa + xb) / 2; O.caja('piedra', xc - 0.15, yF + 0.1, -0.15, xc + 0.15, yF + 0.45, 0.15, sillar, 1, 1); O.caja('liso', xc - 0.05, yF + 0.45, -0.05, xc + 0.05, yF + 1.35, 0.05, C(0x5b5248)); O.caja('liso', xc - 0.05, yF + 0.95, -0.3, xc + 0.05, yF + 1.05, 0.3, C(0x5b5248));
    for (const z of [za + 0.2, zb - 0.2]) { O.caja('piedra', xc - 0.18, yC + 0.25, z - 0.18, xc + 0.18, yC + 0.55, z + 0.18, sillar, 1, 1); O.caja('piedra', xc - 0.16, yC + 0.55, z - 0.16, xc + 0.16, yC + 0.87, z + 0.16, sillar, 1, 1); }
    // cuerpo de la escalera pegado a la espadaña, más claro, con su tejadillo a un agua y una cruz calada
    const ea = xb, eb = xb + 2.2, ez0 = wE / 2 - 0.6, ez1 = wE / 2 + 1.6, ey = yR + 1.6;
    O.caja('revoco', ea, H, ez0, eb, ey, ez1, C(0xeadcc0), 1.5, 1.5);
    O.quad('teja', [eb + 0.35, ey - 0.4, ez1 + 0.35], [eb + 0.35, ey - 0.4, ez0 - 0.35], [ea, ey + 0.35, ez0 - 0.35], [ea, ey + 0.35, ez1 + 0.35], teja, 1, 1);
    O.quad('liso', [eb - 0.9, ey - 1.0, ez1 + 0.02], [eb - 0.7, ey - 1.0, ez1 + 0.02], [eb - 0.7, ey - 0.5, ez1 + 0.02], [eb - 0.9, ey - 0.5, ez1 + 0.02], hueco); O.quad('liso', [eb - 1.0, ey - 0.85, ez1 + 0.02], [eb - 0.6, ey - 0.85, ez1 + 0.02], [eb - 0.6, ey - 0.68, ez1 + 0.02], [eb - 1.0, ey - 0.68, ez1 + 0.02], hueco); }
  // anexo bajo de mampostería en el sur de la cabecera, con tejadillo de teja y puerta oscura
  { const a = xm + 2.6, b = x1 + 0.2, zA = z1, zB = z1 + 3.2, h0 = 3.4, h1 = 2.5;
    O.quad('piedra', [a, -0.4, zB], [b, -0.4, zB], [b, h1, zB], [a, h1, zB], mamp, 2, 2);
    O.quad('piedra', [a, -0.4, zA], [a, -0.4, zB], [a, h1, zB], [a, h0, zA], mamp, 2, 2); O.quad('piedra', [b, -0.4, zB], [b, -0.4, zA], [b, h0, zA], [b, h1, zB], mamp, 2, 2);
    O.quad('teja', [a - 0.3, h1 - 0.05, zB + 0.4], [b + 0.3, h1 - 0.05, zB + 0.4], [b + 0.3, h0 + 0.05, zA], [a - 0.3, h0 + 0.05, zA], teja, 1, 1);
    O.quad('liso', [b - 2.1, 0, zB + 0.02], [b - 0.8, 0, zB + 0.02], [b - 0.8, 2.1, zB + 0.02], [b - 2.1, 2.1, zB + 0.02], C(0x1e1f21)); }
  // ábside semicircular románico (Carlos, fotos de detalle): sillería arenisca, cornisa de taqueado sobre canecillos, tejado de medio cono,
  // y ventana central de columnas con capiteles, arquivoltas y saetera
  { const R = 4.2, Ha = H - 0.4, n = 18, yT = Ha + R * 0.42, v = 0.5, pts = [], are = C(0xdcc49c), are2 = C(0xcfb48a);
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; pts.push([x1 + R * Math.cos(a), -R * Math.sin(a), a]); }
    for (let i = 0; i < n; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      O.quad('piedra', [ax, -0.6, az], [bx, -0.6, bz], [bx, 0.9, bz], [ax, 0.9, az], mamp, 2.2, 2.2);   /* basamento */
      O.quad('revoco', [ax, 0.9, az], [bx, 0.9, bz], [bx, Ha, bz], [ax, Ha, az], are, 1.5, 1.5);
      const sc = (r, y) => [[x1 + (ax - x1) * r / R, y, az * r / R], [x1 + (bx - x1) * r / R, y, bz * r / R]];
      const [e0, e1] = sc(R + v, Ha + 0.25), [c0, c1] = sc(R + 0.32, Ha), [c2, c3] = sc(R + 0.32, Ha + 0.25);
      O.tri('teja', e0, e1, [x1, yT, 0], teja, 1);
      O.quad('liso', [ax, Ha, az], [bx, Ha, bz], c1, c0, are2); O.quad('liso', c0, c1, c3, c2, are);   /* cornisa volada */
      for (let k = 0; k < 3; k++) { const t0 = k / 3, t1 = (k + 0.5) / 3; const p0 = [c0[0] + (c1[0] - c0[0]) * t0, c0[2] + (c1[2] - c0[2]) * t0], p1 = [c0[0] + (c1[0] - c0[0]) * t1, c0[2] + (c1[2] - c0[2]) * t1];
        for (const [y, sh] of [[Ha + 0.03, 0], [Ha + 0.13, 0.5]]) { const q0 = [c0[0] + (c1[0] - c0[0]) * (t0 + sh / 3), c0[2] + (c1[2] - c0[2]) * (t0 + sh / 3)], q1 = [c0[0] + (c1[0] - c0[0]) * Math.min(1, t1 + sh / 3), c0[2] + (c1[2] - c0[2]) * Math.min(1, t1 + sh / 3)];
          O.quad('liso', [q0[0] * 1 + (q0[0] - x1) * 0.012, y, q0[1] * 1.012], [q1[0] + (q1[0] - x1) * 0.012, y, q1[1] * 1.012], [q1[0] + (q1[0] - x1) * 0.012, y + 0.09, q1[1] * 1.012], [q0[0] + (q0[0] - x1) * 0.012, y + 0.09, q0[1] * 1.012], C(0x8a7356)); } }   /* taqueado */
      // canecillo bajo la cornisa en cada tramo
      const am = (pts[i][2] + pts[i + 1][2]) / 2, ux = Math.cos(am), uz = -Math.sin(am), cx = x1 + R * ux, cz = R * uz, tx = -uz, tz = ux;
      O.caja('liso', Math.min(cx - tx * 0.14, cx + ux * 0.34 + tx * 0.14), Ha - 0.42, Math.min(cz - tz * 0.14, cz + uz * 0.34 + tz * 0.14), Math.max(cx - tx * 0.14, cx + ux * 0.34 + tx * 0.14), Ha, Math.max(cz - tz * 0.14, cz + uz * 0.34 + tz * 0.14), are2); }
    // ventana románica en el eje: columnas, capiteles, arquivoltas y saetera
    { const x = x1 + R + 0.02, w = 0.9, y0 = 1.9, y1 = 3.6, r = w / 2;
      for (const s of [-1, 1]) { O.caja('liso', x - 0.02, y0, s * (r + 0.05) - 0.11, x + 0.2, y1, s * (r + 0.05) + 0.11, are2); O.caja('liso', x - 0.02, y1, s * (r + 0.05) - 0.17, x + 0.26, y1 + 0.32, s * (r + 0.05) + 0.17, C(0xc9ad83)); }
      for (const [rr, off, col] of [[r + 0.18, 0.16, are2], [r + 0.42, 0.1, C(0xc9ad83)], [r + 0.55, 0.05, C(0x8a7356)]]) for (let i = 0; i < 10; i++) { const a = Math.PI * i / 10, b = Math.PI * (i + 1) / 10, ri = rr - 0.18;
        O.quad('liso', [x + off, y1 + 0.32 + ri * Math.sin(a), ri * Math.cos(a)], [x + off, y1 + 0.32 + ri * Math.sin(b), ri * Math.cos(b)], [x + off, y1 + 0.32 + rr * Math.sin(b), rr * Math.cos(b)], [x + off, y1 + 0.32 + rr * Math.sin(a), rr * Math.cos(a)], col); }
      O.quad('liso', [x + 0.03, y0 + 0.2, 0.09], [x + 0.03, y0 + 0.2, -0.09], [x + 0.03, y1 + 0.5, -0.09], [x + 0.03, y1 + 0.5, 0.09], hueco); } }
  return { partes: O.cerrar(mats), tipo: 'iglesia' }; }
function cuerpoCasa(O, P, x0, z0, x1, z1, H, o){
  const C = h => new THREE.Color(h), muros = [   /* o = esquina, u = dirección a lo largo, n = hacia fuera */
    { o: [x0, z1], u: [1, 0], n: [0, 1], L: x1 - x0, f: 'frente' }, { o: [x1, z1], u: [0, -1], n: [1, 0], L: z1 - z0, f: 'dcha' },
    { o: [x1, z0], u: [-1, 0], n: [0, -1], L: x1 - x0, f: 'detras' }, { o: [x0, z0], u: [0, 1], n: [-1, 0], L: z1 - z0, f: 'izq' }];
  const en = (m, s, y, off) => [m.o[0] + m.u[0] * s + m.n[0] * off, y, m.o[1] + m.u[1] * s + m.n[1] * off];
  const cara = (k, m, s0, s1, y0, y1, col, su, sv, off = 0) => O.quad(k, en(m, s0, y0, off), en(m, s1, y0, off), en(m, s1, y1, off), en(m, s0, y1, off), col, su, sv);
  const bulto = (k, m, s0, s1, y0, y1, sal, col) => {   /* caja pegada a la fachada que sale «sal» metros */
    const a = en(m, s0, 0, 0), b = en(m, s1, 0, sal); O.caja(k, Math.min(a[0], b[0]), y0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), y1, Math.max(a[2], b[2]), col); };
  for (const m of muros) { cara(o.pared, m, 0, m.L, o.zoc ? o.zoc.h : (o.base != null ? o.base : -0.8), H, o.col, o.su || 1.5, o.su || 1.5);   /* v312: o.base, muros que empiezan en alto (ático) */
    if (o.zoc) cara(o.zoc.k, m, -0.02, m.L + 0.02, -0.8, o.zoc.h, o.zoc.col, o.zoc.su || 2, o.zoc.su || 2, 0.05); }
  // tejado
  const v = o.vuelo ?? 0.45, yE = H, W = z1 - z0, L = x1 - x0, zm = (z0 + z1) / 2, t = o.tejado;
  if (t === 'plano') { const tz = [0xd7a27e, 0xcf9a74, 0xc9c3b8, 0xd2c6ae, 0xbdb7ac][Math.abs(Math.round(x0 * 13 + z1 * 7 + H * 3)) % 5];   /* v340 (Carlos: «esta azotea de bloque no queda bien en la cámara dron»): baldosín catalán o tela gris, con juntas y manchas */
    O.quad('azotea', [x0, H + 0.02, z1], [x1, H + 0.02, z1], [x1, H + 0.02, z0], [x0, H + 0.02, z0], C(tz), 3, 3);
    for (const m of muros) { cara(o.pared, m, 0, m.L, H, H + 0.9, o.col, 1.5, 1.5); cara('liso', m, -0.1, m.L + 0.1, H + 0.9, H + 1.0, C(0xd8d4cc), 1, 1, 0.08); } }
  else { const h = W / 2 * (o.pend || 0.42), yR = yE + h, cuatro = t === 'cuatro', r0 = cuatro ? x0 + Math.min(W / 2, L / 2 - 0.3) : x0 - v, r1 = cuatro ? x1 - Math.min(W / 2, L / 2 - 0.3) : x1 + v, tc = o.teja;
    O.quad('teja', [x0 - v, yE - v * 0.42, z1 + v], [x1 + v, yE - v * 0.42, z1 + v], [r1, yR, zm], [r0, yR, zm], tc, 1, 1);
    O.quad('teja', [x1 + v, yE - v * 0.42, z0 - v], [x0 - v, yE - v * 0.42, z0 - v], [r0, yR, zm], [r1, yR, zm], tc, 1, 1);
    if (cuatro) { O.tri('teja', [x1 + v, yE - v * 0.42, z1 + v], [x1 + v, yE - v * 0.42, z0 - v], [r1, yR, zm], tc); O.tri('teja', [x0 - v, yE - v * 0.42, z0 - v], [x0 - v, yE - v * 0.42, z1 + v], [r0, yR, zm], tc); }
    else { O.tri(o.pared, [x1, yE, z1], [x1, yE, z0], [x1, yR, zm], o.col, 1.5); O.tri(o.pared, [x0, yE, z0], [x0, yE, z1], [x0, yR, zm], o.col, 1.5); }
    O.caja('teja', Math.min(r0, r1) - 0.05, yR - 0.08, zm - 0.14, Math.max(r0, r1) + 0.05, yR + 0.1, zm + 0.14, tc.clone().multiplyScalar(0.85));   /* caballete */
    // alero: canto blanco o de madera bajo la teja
    O.quad('liso', [x0 - v, yE - v * 0.42 - 0.12, z1 + v], [x1 + v, yE - v * 0.42 - 0.12, z1 + v], [x1 + v, yE - v * 0.42, z1 + v], [x0 - v, yE - v * 0.42, z1 + v], o.alero || C(0xeeeeea));
    O.quad('liso', [x1 + v, yE - v * 0.42 - 0.12, z0 - v], [x0 - v, yE - v * 0.42 - 0.12, z0 - v], [x0 - v, yE - v * 0.42, z0 - v], [x1 + v, yE - v * 0.42, z0 - v], o.alero || C(0xeeeeea)); }
  return { muros, cara, bulto, en }; }
/* 6-dic (Carlos: «falta la casa en mi finca»): la casa de la finca (fabricarFinca de monumentos.js la pide), copiada del simulador viejo */
function casaCarlos(O, hx0, hz0, hx1, hz1){
  const C = h => new THREE.Color(h), piedra = C(0xffffff), base = C(0xe8dfcf), crema = C(0xf1e8d6), madera = C(0x6a4126), negro = C(0x1d1e20), teja = C(0xd8b8a4), hueco = C(0x2a2826);
  const yS = 0.6, H0 = yS + 2.75, px0 = hx1 - 5.6, pz0 = hz1 - 3.2, zm = (hz0 + hz1) / 2, yR = H0 + (hz1 - hz0) / 2 * 0.3, vz = 0.9, vx = 0.7;
  const muro = (a, b, k, col, su) => O.quad(k, [a[0], -0.4, a[1]], [b[0], -0.4, b[1]], [b[0], H0, b[1]], [a[0], H0, a[1]], col, su, su);
  muro([hx0, hz0], [hx1, hz0], 'mampuesto', piedra, 2.5); muro([hx1, hz0], [hx1, pz0], 'mampuesto', piedra, 2.5); muro([hx1, pz0], [px0, pz0], 'revoco', crema, 1.5);
  muro([px0, pz0], [px0, hz1], 'revoco', crema, 1.5); muro([px0, hz1], [hx0, hz1], 'mampuesto', piedra, 2.5); muro([hx0, hz1], [hx0, hz0], 'mampuesto', piedra, 2.5);
  // hastiales de piedra en los dos extremos (el del porche apoya en la viga)
  O.tri('mampuesto', [hx0, H0, hz1], [hx0, H0, hz0], [hx0, yR, zm], piedra, 2.5); O.tri('mampuesto', [hx1, H0, hz0], [hx1, H0, hz1], [hx1, yR, zm], piedra, 2.5);
  // zócalo de piedra clara labrada, postes de madera en las esquinas y remate de madera en el pico de los hastiales (como en la foto)
  for (const [xa, za, xb, zb] of [[hx0 - 0.08, hz0 - 0.08, hx1 + 0.08, hz0 + 0.1], [hx0 - 0.08, hz1 - 0.1, px0, hz1 + 0.08], [hx0 - 0.08, hz0 - 0.08, hx0 + 0.1, hz1 + 0.08], [hx1 - 0.1, hz0 - 0.08, hx1 + 0.08, pz0]]) O.caja('piedra', xa, -0.4, za, xb, yS - 0.05, zb, base, 1.2, 1.2);
  for (const [x, z] of [[hx0, hz0], [hx1, hz0], [hx0, hz1]]) O.caja('liso', x - 0.17, yS - 0.05, z - 0.17, x + 0.17, H0, z + 0.17, madera);
  for (const x of [hx0 - 0.04, hx1 + 0.04]) { O.caja('liso', x - 0.12, yR - 1.0, zm - 0.13, x + 0.12, yR, zm + 0.13, madera); O.caja('liso', x - 0.1, H0 - 0.05, hz0, x + 0.1, H0 + 0.15, hz1, madera); }
  // tejado de dos aguas (caballete norte-sur), con tablas de alero y de testero marrones
  const yE = H0 - vz * 0.3;
  O.quad('teja', [hx0 - vx, yE, hz1 + vz], [hx1 + vx, yE, hz1 + vz], [hx1 + vx, yR, zm], [hx0 - vx, yR, zm], teja, 1, 1);
  O.quad('teja', [hx1 + vx, yE, hz0 - vz], [hx0 - vx, yE, hz0 - vz], [hx0 - vx, yR, zm], [hx1 + vx, yR, zm], teja, 1, 1);
  O.caja('teja', hx0 - vx, yR - 0.06, zm - 0.14, hx1 + vx, yR + 0.1, zm + 0.14, teja.clone().multiplyScalar(0.85));
  for (const z of [hz1 + vz, hz0 - vz]) O.caja('liso', hx0 - vx, yE - 0.28, Math.min(z, z + Math.sign(z) * 0.06), hx1 + vx, yE, Math.max(z, z + Math.sign(z) * 0.06), madera);
  for (const x of [hx0 - vx, hx1 + vx]) for (const s of [-1, 1]) { const zE = s > 0 ? hz1 + vz : hz0 - vz; O.quad('liso', [x, yE - 0.28, zE], [x, yR - 0.28, zm], [x, yR, zm], [x, yE, zE], madera); }
  for (const x of [hx0 - 0.02, hx1 + 0.02]) O.quad('liso', [x, yE - 0.05, hz0 - vz + 0.3], [x, yE - 0.05, hz1 + vz - 0.3], [x, H0, hz1], [x, H0, hz0], madera);   /* sofito bajo el vuelo del testero */
  // porche: suelo de barro cocido sobre el zócalo, vigas y postes de madera, barandilla negra y escalones de piedra
  O.caja('piedra', px0, -0.4, pz0, hx1 + 0.3, yS - 0.06, hz1 + 0.3, piedra, 2, 2); O.quad('liso', [px0, yS + 0.01, hz1 + 0.3], [hx1 + 0.3, yS + 0.01, hz1 + 0.3], [hx1 + 0.3, yS + 0.01, pz0], [px0, yS + 0.01, pz0], C(0xb76a4d)); O.caja('liso', px0, yS - 0.06, pz0, hx1 + 0.3, yS, hz1 + 0.3, C(0xb76a4d));   /* v339 (Carlos: «esas baldosas parpadean»): la losa de piedra y el suelo de barro estaban a 1 cm; ahora el barro es una losa propia */
  O.caja('liso', px0, H0 - 0.3, hz1 - 0.12, hx1 + 0.12, H0, hz1 + 0.12, madera); O.caja('liso', hx1 - 0.12, H0 - 0.3, pz0, hx1 + 0.12, H0, hz1 + 0.12, madera);
  const posts = [[hx1, hz1], [(px0 + hx1) / 2, hz1], [hx1, pz0 + 0.15], [px0 + 0.15, hz1]];
  for (const [x, z] of posts) O.caja('liso', x - 0.17, yS, z - 0.17, x + 0.17, H0 - 0.3, z + 0.17, madera);
  const esc0 = px0 + 0.5, esc1 = px0 + 1.7, baranda = (a, b) => { if (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) < 0.3) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.12);
    O.caja('liso', Math.min(a[0], b[0]) - 0.03, yS + 0.95, Math.min(a[1], b[1]) - 0.03, Math.max(a[0], b[0]) + 0.03, yS + 1.0, Math.max(a[1], b[1]) + 0.03, negro);
    O.caja('liso', Math.min(a[0], b[0]) - 0.02, yS + 0.08, Math.min(a[1], b[1]) - 0.02, Math.max(a[0], b[0]) + 0.02, yS + 0.12, Math.max(a[1], b[1]) + 0.02, negro);
    for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; O.caja('liso', x - 0.012, yS + 0.1, z - 0.012, x + 0.012, yS + 0.97, z + 0.012, negro); } };
  baranda([esc1, hz1 + 0.15], [hx1, hz1 + 0.15]); baranda([hx1 + 0.15, hz1], [hx1 + 0.15, pz0 + 0.3]);
  for (let k = 0; k < 3; k++) O.caja('piedra', esc0, -0.2, hz1 + 0.3 + k * 0.32, esc1, yS - (k + 1) * 0.2, hz1 + 0.3 + (k + 1) * 0.32, piedra, 1, 1);
  // puerta y ventana bajo el porche (pared crema), ventanas con reja en la piedra
  O.quad('puerta', [px0 + 0.02, yS, hz1 - 1.9], [px0 + 0.02, yS, hz1 - 0.9], [px0 + 0.02, yS + 2.15, hz1 - 0.9], [px0 + 0.02, yS + 2.15, hz1 - 1.9], madera, 1, 2.15);
  const vent = (k, a, u, nx, nz, w = 1.2, hv = 1.3, y = yS + 0.9, rejas = true) => { const b = [a[0] + u[0] * w, a[1] + u[1] * w], o = 0.04;
    O.quad(k, [a[0] + nx * o, y, a[1] + nz * o], [b[0] + nx * o, y, b[1] + nz * o], [b[0] + nx * o, y + hv, b[1] + nz * o], [a[0] + nx * o, y + hv, a[1] + nz * o], madera, w, hv);
    if (rejas) O.caja('liso', Math.min(a[0], b[0]) - 0.12 + nx * 0.02, y + hv, Math.min(a[1], b[1]) - 0.12 + nz * 0.02, Math.max(a[0], b[0]) + 0.12 + nx * 0.1, y + hv + 0.2, Math.max(a[1], b[1]) + 0.12 + nz * 0.1, madera);
    if (rejas) for (let i = 1; i < 6; i++) { const x = a[0] + u[0] * w * i / 6 + nx * 0.1, z = a[1] + u[1] * w * i / 6 + nz * 0.1; O.caja('liso', x - 0.012, y, z - 0.012, x + 0.012, y + hv, z + 0.012, negro); } };
  vent('ventana', [hx1 - 1.6, pz0], [-1, 0], 0, 1, 1.4, 1.4, yS + 0.8, false);
  for (const x of [px0 - 4.6, px0 - 9.4]) if (x > hx0 + 0.6) vent('ventana', [x, hz1], [1, 0], 0, 1);
  for (const x of [hx0 + 2, hx0 + 6.2, hx0 + 10.4]) vent('ventana', [x, hz0], [1, 0], 0, -1);
  vent('ventana', [hx0, hz0 + 3.6], [0, 1], -1, 0); vent('ventana', [hx1, hz0 + 2.4], [0, 1], 1, 0);
  // macetas y arbustos al pie del zócalo, como en la foto
  for (const [x, z, r] of [[px0 - 1.2, hz1 + 0.9, 0.8], [px0 - 4.0, hz1 + 0.8, 0.6], [hx1 + 0.9, hz0 + 1.2, 0.7]]) O.caja('liso', x - r, 0, z - r * 0.7, x + r, r * 1.5, z + r * 0.7, C(0x4e7a37));
  return { H: yR - (hz1 - hz0) / 2 * 0.3 + 0.0 + 0.0 + (yR - H0) * 0 , sP: esc0 + 0.6 - hx0 }; }