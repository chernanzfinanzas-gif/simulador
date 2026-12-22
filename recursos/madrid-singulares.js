/* 6-dic (Carlos: «la estatua de plaza de España, el hotel y la torre alta de pisos la teníamos modelizada y en Gran Vía el edificio Capitol y el de Telefónica»): modelos copiados tal cual del simulador viejo (index limpia, v372-v380) con lo que usan por dentro. */
var log = window.log || ((t) => { (window.C5 || {}).ultimoLog = t; });
function edificioEspana(aFrente, hL){ const g = new THREE.Group(), M = obraMadrid(), ca = Math.cos(aFrente), sa = Math.sin(aFrente), U = (du, dv) => [du * ca - dv * sa, du * sa + dv * ca];
  const R = (u0, u1, v0, v1) => [U(u1, v0), U(u1, v1), U(u0, v1), U(u0, v0)], base = R(-25, 25, -35, 35); let yb = Infinity; for (const [x, z] of base) yb = Math.min(yb, hL(x, z)); yb = Math.min(yb, hL(0, 0));
  const blanco = tono(0xece7dc), piedra = tono(0xf3efe6), rojo = tono(0x9a3b2e), vid = tono(0x2a3036), cris = tono(0x39434b), piso = 3.6, bajo = 5.6, nivel = n => yb + bajo + n * piso;
  const H1 = nivel(12), H2 = nivel(18), H3 = nivel(24), opc = (c) => ({ piso, paso: 2.9, bajo, marco: piedra, cornisa: piedra, colZ: tono(0xd6d0c4), zocalo: 0.8 });
  const cuerpo = (P, y0, y1, col, o) => { fachadas(M, P, y0, y1, col, vid, 0, Object.assign(opc(col), o || {})); M.lamina(P, y1 - 0.02, tono(0xb9b3a8)); };
  cuerpo(base, yb, H1, blanco);   /* base: 13 plantas */
  for (const s of [-1, 1]) cuerpo(R(21.5, 25.25, s > 0 ? 22 : -30, s > 0 ? 30 : -22), nivel(1), H1 - 1.2, rojo, { bajo: piso });   /* franjas rojas de las alas */
  cuerpo(R(-16, 25, -17, 17), H1 - 0.5, H2, blanco, { bajo: piso });   /* cuerpo central hasta la 19 */
  cuerpo(R(21.5, 25.3, -9, 9), nivel(1), H2 - 2.5, rojo, { bajo: piso });   /* gran franja roja central */
  cuerpo(R(-9, 13, -10, 10), H2 - 0.5, H3, blanco, { bajo: piso });   /* torre */
  cuerpo(R(-6, 9, -6.5, 6.5), H3 - 0.5, H3 + 6.5, blanco, { bajo: 2.6 });   /* remate */
  cuerpo(R(-2.5, 4.5, -3, 3), H3 + 6, H3 + 12, piedra, { bajo: 2.2 });   /* templete */
  M.caja(...U(1, 0), aFrente, 2.6, 2.6, H3 + 12, H3 + 13.2, piedra); M.cil(...U(1, 0), 1.2, 0.15, H3 + 13.2, H3 + 16.5, piedra, 8, true);   /* aguja */
  for (const [u0, u1, v0, v1, y] of [[-25, 25, -35, 35, H1], [-16, 25, -17, 17, H2], [-9, 13, -10, 10, H3], [-6, 9, -6.5, 6.5, H3 + 6.5]]) for (const [u, v] of [[u0, v0], [u0, v1], [u1, v0], [u1, v1], [u1, (v0 + v1) / 2 - 4], [u1, (v0 + v1) / 2 + 4]]) {
    const [x, z] = U(u - Math.sign(u) * 0.8, v - Math.sign(v || 1) * 0.8); M.caja(x, z, aFrente, 1.1, 1.1, y, y + 2.2, piedra); M.cil(x, z, 0.55, 0.05, y + 2.2, y + 4.2, piedra, 6, true); }   /* pináculos */
  /* escaparates de la planta baja, con pilastras */
  for (const [a, b] of [[base[0], base[1]], [base[1], base[2]], [base[2], base[3]], [base[3], base[0]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, an = Math.atan2(uz, ux); let nx = uz, nz = -ux; if (nx * (a[0] + b[0]) + nz * (a[1] + b[1]) < 0) { nx = -nx; nz = -nz; }
    for (let t = 3; t < L - 2; t += 6.2) { const x = a[0] + ux * (t + 2.6) + nx * 0.12, z = a[1] + uz * (t + 2.6) + nz * 0.12; M.caja(x, z, an, 2.5, 0.08, yb + 0.4, yb + 4.6, cris); const px = a[0] + ux * t + nx * 0.2, pz = a[1] + uz * t + nz * 0.2; M.caja(px, pz, an, 0.45, 0.25, yb - 0.5, yb + 5.4, piedra); } }
  /* portada barroca en el centro de la fachada de la plaza */
  { const [x, z] = U(25.4, 0); M.caja(x, z, aFrente, 0.5, 5.2, yb - 0.5, nivel(3), tono(0xe3d9c3)); const [x2, z2] = U(25.75, 0); M.caja(x2, z2, aFrente, 0.25, 2.4, yb, yb + 6.2, vid);
    for (const dv of [-4.4, 4.4]) { const [cx, cz] = U(26.1, dv); M.cil(cx, cz, 0.42, 0.38, yb, nivel(1) + 1, piedra, 10); M.caja(cx, cz, aFrente, 0.7, 0.7, nivel(1) + 1, nivel(1) + 1.8, piedra); }
    const [fx, fz] = U(25.9, 0); M.caja(fx, fz, aFrente, 0.4, 5.6, nivel(1) + 1.8, nivel(1) + 2.6, piedra); M.caja(fx, fz, aFrente, 0.35, 3.2, nivel(1) + 2.6, nivel(3) + 1.5, tono(0xe3d9c3)); M.cil(fx, fz, 1.1, 0.1, nivel(3) + 1.5, nivel(3) + 4, piedra, 8, true); }
  /* letreros rojos de Riu (arriba de la torre y del ala derecha) */
  { const [x, z] = U(9.2, 0); M.caja(x, z, aFrente, 0.25, 4.2, H3 + 6.6, H3 + 8.2, tono(0xd0202a)); const [x2, z2] = U(25.4, 26); M.caja(x2, z2, aFrente, 0.25, 4.2, H1 + 0.2, H1 + 1.8, tono(0xd0202a)); }
  const me = new THREE.Mesh(texturizarObra(M.out), matsObra()); me.castShadow = me.receiveShadow = true; g.add(me); g.userData.alto = H3 + 16.5 - yb; return g; }
function torreMadrid(aFrente, hL){ const g = new THREE.Group(), M = obraMadrid(), ca = Math.cos(aFrente), sa = Math.sin(aFrente), U = (du, dv) => [du * ca - dv * sa, du * sa + dv * ca];
  const R = (u0, u1, v0, v1) => [U(u1, v0), U(u1, v1), U(u0, v1), U(u0, v0)], Ch = (u0, u1, v0, v1, c) => [U(u1, v0 + c), U(u1, v1 - c), U(u1 - c, v1), U(u0 + c, v1), U(u0, v1 - c), U(u0, v0 + c), U(u0 + c, v0), U(u1 - c, v0)];
  const base = R(-24, 18, -42, 30); let yb = Infinity; for (const [x, z] of base) yb = Math.min(yb, hL(x, z)); yb = Math.min(yb, hL(0, 0));
  const crema = tono(0xeadfcf), piedra = tono(0xf4eee4), vid = tono(0x2a3036), cris = tono(0x37414a), piso = 3.55, bajo = 5.4, nivel = n => yb + bajo + n * piso;
  const op = o => Object.assign({ piso, paso: 2.6, bajo: piso, marco: piedra, cornisa: piedra }, o || {});
  const cuerpo = (P, y0, y1, o) => { fachadas(M, P, y0, y1, crema, vid, 0, op(o)); M.lamina(P, y1 - 0.02, tono(0xb8b2a6)); };
  cuerpo(base, yb, nivel(3), { bajo, zocalo: 0.8, colZ: tono(0x8f8a80) });   /* base comercial */
  { const P = base; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, an = Math.atan2(uz, ux); let nx = uz, nz = -ux; if (nx * (a[0] + b[0]) + nz * (a[1] + b[1]) < 0) { nx = -nx; nz = -nz; }
    const [mx, mz] = [(a[0] + b[0]) / 2 + nx * 0.1, (a[1] + b[1]) / 2 + nz * 0.1]; M.caja(mx, mz, an, L / 2 - 0.5, 0.08, yb + 0.3, yb + 4.7, cris); M.caja(mx + nx * 0.5, mz + nz * 0.5, an, L / 2, 0.6, yb + 4.9, yb + 5.3, piedra); } }   /* escaparates y marquesina */
  cuerpo(R(-20, 10, -40, -16), nivel(3) - 0.4, nivel(11));   /* ala de 12 plantas */
  cuerpo(R(-20, 2, -34, -16), nivel(11) - 0.4, nivel(14));   /* y su retranqueo hasta la 15 */
  const T = Ch(-10, 10, -16, 18, 4.2); cuerpo(T, nivel(3) - 0.4, nivel(31));   /* torre */
  for (let f = 4; f < 31; f++) { const y = nivel(f) - 0.05; for (const [u, v, s1, s2] of [[10, 18, 1, 1], [10, -16, 1, -1], [-10, 18, -1, 1], [-10, -16, -1, -1]]) { const [x, z] = U(u - s1 * 2.1 + s1 * 0.7, v - s2 * 2.1 + s2 * 0.7); M.caja(x, z, aFrente + Math.PI / 4 * s1 * s2, 3.4, 1.3, y, y + 0.22, piedra); M.caja(x, z, aFrente + Math.PI / 4 * s1 * s2, 3.3, 1.2, y + 0.22, y + 1.15, tono(0xd9cfbf)); } }   /* terrazas de las esquinas */
  const T2 = Ch(-8.5, 8.5, -14, 16, 3.6); cuerpo(T2, nivel(31) - 0.4, nivel(33)); M.lamina(Ch(-10.8, 10.8, -16.8, 18.8, 4.6), nivel(31) - 0.6, piedra); M.lamina(Ch(-10.8, 10.8, -16.8, 18.8, 4.6), nivel(31) - 0.3, piedra);   /* cornisa volada y primer remate */
  const T3 = Ch(-6, 6, -10, 12, 2.6); cuerpo(T3, nivel(33) - 0.4, nivel(35) + 1); M.lamina(Ch(-9.2, 9.2, -14.8, 16.8, 3.8), nivel(33) - 0.3, piedra);
  { const [x, z] = U(0, 1); M.cil(x, z, 0.35, 0.12, nivel(35) + 1, nivel(35) + 13, tono(0x9aa0a6), 6, true); const [x2, z2] = U(3, -4); M.cil(x2, z2, 0.2, 0.08, nivel(35) + 1, nivel(35) + 7, tono(0x9aa0a6), 6, true); }   /* antenas */
  const me = new THREE.Mesh(texturizarObra(M.out), matsObra()); me.castShadow = me.receiveShadow = true; g.add(me); g.scale.set(0.85, 1, 0.85); return g; }
function edificioCapitol(aFrente, s, hL){ const g = new THREE.Group(), M = obraMadrid(), ca = Math.cos(aFrente), sa = Math.sin(aFrente), U = (du, dv) => [du * ca - dv * s * sa, du * sa + dv * s * ca];
  const arco = (cu, cv, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });
  const sent = P => { let ar = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; ar += a[0] * b[1] - b[0] * a[1]; } return ar > 0 ? P.slice().reverse() : P; };
  const anillo = (cu, cv, r, a0, a1, y0, y1, ancho, col) => { const pts = arco(cu, cv, r, a0, a1, 18).map(([u, v]) => U(u, v)); for (let i = 0; i + 1 < pts.length; i++) { const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], L = Math.hypot(x2 - x1, z2 - z1); M.caja((x1 + x2) / 2, (z1 + z2) / 2, Math.atan2(z2 - z1, x2 - x1), L / 2 + 0.04, ancho, y0, y1, col); } };
  const cuerpoL = [[12, -25], [12, 14], ...arco(5, 14, 7, 0, 150, 14).slice(1), [-22, -25]], torreL = [[10, 6], [10, 15], ...arco(5, 15, 5, 0, 150, 12).slice(1), [-2, 8]];
  const P1 = sent(cuerpoL.map(([u, v]) => U(u, v))), P2 = sent(torreL.map(([u, v]) => U(u, v))); let yb = Infinity; for (const [x, z] of P1) yb = Math.min(yb, hL(x, z)); yb = Math.min(yb, hL(0, 0));
  const piedra = tono(0xd6ccbf), claro = tono(0xece6dc), vid = tono(0x2a3036), cris = tono(0x3a4650), piso = 3.3, bajo = 6, nivel = n => yb + bajo + n * piso, H1 = nivel(9), H2 = yb + 49;
  fachadas(M, P1, yb, H1, piedra, vid, 0, { piso, paso: 2.2, bajo, marco: claro, cornisa: claro, zocalo: 1, colZ: tono(0x8c877e) }); M.lamina(P1, H1 - 0.02, tono(0xb9b3a8));
  fachadas(M, P2, H1 - 0.4, H2, piedra, vid, 0, { piso, paso: 2.2, bajo: piso, marco: claro, cornisa: claro }); M.lamina(P2, H2 - 0.02, tono(0xb9b3a8));
  for (let f = 0; f < 9; f++) { const y = nivel(f); anillo(5, 14, 7.05, -8, 152, y + 1.05, y + piso - 0.25, 0.12, cris); anillo(5, 14, 7.45, -8, 152, y - 0.3, y + 1.05, 0.45, claro);
    for (let ang = -6; ang <= 150; ang += 9) { const [x, z] = U(5 + 7.2 * Math.cos(ang * Math.PI / 180), 14 + 7.2 * Math.sin(ang * Math.PI / 180)); M.caja(x, z, 0, 0.09, 0.09, y + 1.05, y + piso - 0.25, claro); } }   /* montantes */   /* cintas de la proa */
  for (let y = H1 + 0.3; y + piso < H2 - 3.2; y += piso) { anillo(5, 15, 5.05, -5, 150, y + 1.0, y + piso - 0.3, 0.1, cris); anillo(5, 15, 5.35, -5, 150, y - 0.2, y + 1.0, 0.3, claro); }   /* cintas del torreón */
  anillo(5, 15, 5.08, -10, 190, H2 - 3.0, H2 - 0.5, 0.1, cris);   /* linterna de cristal */
  { const [cx, cz] = U(5, 15); M.cil(cx, cz, 5.4, 5.3, H2, H2 + 1.3, claro, 20); M.cil(cx, cz, 5.0, 3.6, H2 + 1.3, H2 + 2.4, piedra, 20); }   /* remate redondo */
  { const [x, z] = U(5, 15); M.caja(x, z, aFrente, 3.4, 0.12, H2 + 3.6, H2 + 4.9, tono(0xf7f4ee)); M.caja(x, z, aFrente, 3.9, 0.12, H2 + 2.4, H2 + 3.6, tono(0xd5161f)); for (const dv of [-3, 3]) { const [px, pz] = U(5 + dv, 15); M.caja(px, pz, aFrente, 0.06, 0.06, H2 + 2.2, H2 + 4.9, tono(0x3a3a3a)); } }   /* CAPITOL y Vodafone sobre su armazón */
  { const w = 10, y0 = H1 + 3.2, y1 = H1 + 13, dvP = 20.6; const [bx, bz] = U(5, dvP - 0.15); M.caja(bx, bz, aFrente, w / 2 + 0.3, 0.12, y0 - 0.3, y1 + 0.3, tono(0xf2f2f2));   /* panel del neón, mirando a Callao */
    const cols = [0x3a7ae2, 0xe23a3a, 0xf2c230, 0x3aa84a, 0xe23a3a, 0x3a7ae2, 0xf2c230, 0x3aa84a, 0xe23a3a, 0x3aa84a], n = cols.length;
    for (let i = 0; i < n; i++) { const du = 5 - w / 2 + (i + 0.5) * w / n, [x, z] = U(du, dvP); M.caja(x, z, aFrente, w / n / 2 - 0.08, 0.1, y0, y1, tono(cols[i])); }
    for (let k = 0; k < 8; k++) { const [x, z] = U(5 - 4 + k * 1.15, dvP + 0.2); M.caja(x, z, aFrente, 0.6, 0.08, y0 + 2 + k * 0.85, y0 + 3 + k * 0.85, tono(0xfff6c8)); } }   /* «Schweppes» en diagonal */
  { const y = yb + 5.2; anillo(5, 14, 9.2, -10, 160, y, y + 0.45, 2.1, claro); const [x, z] = U(13.4, -6); M.caja(x, z, aFrente, 1.4, 20, y, y + 0.45, claro); }   /* marquesina curva */
  for (const a of [10, 45, 80, 115, 145]) { const [u, v] = [5 + 7.6 * Math.cos(a * Math.PI / 180), 14 + 7.6 * Math.sin(a * Math.PI / 180)], [x, z] = U(u, v); M.cil(x, z, 0.35, 0.35, yb, yb + 5.2, claro, 8); }   /* pilares bajo la marquesina */
  const me = new THREE.Mesh(texturizarObra(M.out), matsObra()); me.castShadow = me.receiveShadow = true; g.add(me); return g; }
function edificioTelefonica(aFrente, hL){ const g = new THREE.Group(), M = obraMadrid(), ca = Math.cos(aFrente), sa = Math.sin(aFrente), U = (du, dv) => [du * ca - dv * sa, du * sa + dv * ca];
  const R = (u0, u1, v0, v1) => [U(u1, v0), U(u1, v1), U(u0, v1), U(u0, v0)], base = R(-26, 23.5, -23.5, 23.5); let yb = Infinity; for (const [x, z] of base) yb = Math.min(yb, hL(x, z)); yb = Math.min(yb, hL(0, 0));
  const blanco = tono(0xece6da), piedra = tono(0xf4efe5), gran = tono(0x9e988c), vid = tono(0x2a3036), azul = tono(0x2a6fd6), piso = 3.8, bajo = 6.5, nivel = n => yb + bajo + n * piso;
  const cuerpo = (P, y0, y1, o) => { fachadas(M, P, y0, y1, blanco, vid, 0, Object.assign({ piso, paso: 2.5, bajo: piso, marco: piedra, cornisa: piedra }, o || {})); M.lamina(P, y1 - 0.02, tono(0xb9b3a8)); };
  const T = [[-26, 23.5, -23.5, 23.5, nivel(10)], [-20, 19, -17, 17, nivel(13)], [-13, 15, -10.5, 10.5, nivel(15)], [-6.5, 8.5, -7, 7, nivel(19)], [-4.5, 6.5, -5, 5, nivel(20) + 1]];
  let y0 = yb; T.forEach(([u0, u1, v0, v1, y1], i) => { cuerpo(R(u0, u1, v0, v1), i ? y0 - 0.4 : yb, y1, i ? null : { bajo, zocalo: 2 * piso, colZ: gran }); if (i < 4) for (const [u, v] of [[u0, v0], [u0, v1], [u1, v0], [u1, v1]]) { const [x, z] = U(u - Math.sign(u) * 0.9, v - Math.sign(v) * 0.9); M.caja(x, z, aFrente, 0.9, 0.9, y1, y1 + 2.4, piedra); M.cil(x, z, 0.5, 0.05, y1 + 2.4, y1 + 4.2, piedra, 6, true); } y0 = y1; });
  { const yR = nivel(18) - 0.5; for (const [u, v, a] of [[8.6, 0, 0], [-6.6, 0, 0], [0.9, 7.1, 1], [0.9, -7.1, 1]]) { const [x, z] = U(u, v); M.caja(x, z, aFrente, a ? 2.2 : 0.12, a ? 0.12 : 2.2, yR, yR + 4.4, azul); } }   /* relojes */
  { const yT = nivel(20) + 1, [x, z] = U(1, 0); M.cil(x, z, 3.2, 0.6, yT, yT + 4, piedra, 4, true); M.cil(x, z, 0.3, 0.1, yT + 4, yT + 11, tono(0x9aa0a6), 6, true); }   /* remate y antenas */
  { const [x, z] = U(23.9, 0); M.caja(x, z, aFrente, 0.4, 5.5, yb - 0.5, nivel(2) + 1, tono(0xd9cfbd)); const [x2, z2] = U(24.2, 0); M.caja(x2, z2, aFrente, 0.25, 2.6, yb, yb + 6.5, vid); const [x3, z3] = U(24.3, 0); M.caja(x3, z3, aFrente, 0.5, 3.4, nivel(1), nivel(1) + 0.5, piedra);
    for (const dv of [-4.6, 4.6]) { const [cx, cz] = U(24.4, dv); M.cil(cx, cz, 0.45, 0.4, yb, nivel(2), piedra, 10); } }   /* portada */
  const me = new THREE.Mesh(texturizarObra(M.out), matsObra()); me.castShadow = me.receiveShadow = true; g.add(me); return g; }
function monumentoCervantes(aFrente, hL){ const g = new THREE.Group(), M = obraMadrid(), ca = Math.cos(aFrente), sa = Math.sin(aFrente);
  const U = (du, dv) => [du * ca - dv * sa, du * sa + dv * ca];   /* du: hacia el frente (oeste); dv: de lado */
  let y0 = -Infinity; for (const [du, dv] of [[-9, -10], [-9, 10], [27, -11], [27, 11], [0, 0], [12, 0]]) { const [x, z] = U(du, dv); y0 = Math.max(y0, hL(x, z)); }
  const piedra = tono(0xd6ccb4), gran = tono(0xa8a49a), agua = MAD.agua();
  const B = (du, dv, hu, hv, ya, yb, col) => { const [x, z] = U(du, dv); M.caja(x, z, aFrente, hu, hv, y0 + ya, y0 + yb, col); };
  const Cy = (du, dv, r0, r1, ya, yb, col, n) => { const [x, z] = U(du, dv); M.cil(x, z, r0, r1, y0 + ya, y0 + yb, col, n || 12, true); };
  // escalinata de granito y estanque al frente
  B(4, 0, 12.5, 9.5, -1.5, 0.35, gran); B(3.5, 0, 11.3, 8.3, 0.35, 0.7, gran); B(3, 0, 10.1, 7.1, 0.7, 1.05, gran);
  B(22, 0, 5.5, 10.5, -1.2, 0.45, gran); B(22, 0, 5.0, 10.0, 0.2, 0.3, agua);
  // el monolito: cuerpo bajo con pilastras, cornisa, cuerpo alto con nervios, ático y el globo
  B(-1, 0, 4, 4.6, 1.05, 13, piedra); for (const s of [-1, 1]) for (const du of [-4.1, 2.1]) B(du, s * 4.75, 0.45, 0.35, 1.05, 13, piedra);
  B(-1, 0, 4.4, 5.0, 13, 14.2, piedra); B(-1, 0, 4.8, 5.4, 14.2, 14.6, piedra);
  B(-1, 0, 3.1, 3.6, 14.6, 24.5, piedra); for (const s of [-1, 1]) B(-1, s * 3.75, 3.2, 0.25, 14.6, 24.5, piedra); for (const du of [-4.3, 2.3]) B(du, 0, 0.25, 3.0, 14.6, 24.5, piedra);
  B(-1, 0, 3.5, 4.0, 24.5, 25.3, piedra); B(-1, 0, 2.6, 2.9, 25.3, 28, piedra);
  Cy(-1, 0, 1.3, 2.3, 30.2 - 2.3, 30.2, piedra, 16); Cy(-1, 0, 2.3, 1.3, 30.2, 32.5, piedra, 16);   /* el globo */
  B(4.6, 0, 1.6, 2.3, 1.05, 5.8, piedra); B(4.6, 0, 1.9, 2.6, 5.8, 6.3, piedra);   /* pedestal de Cervantes */
  B(12, 0, 3.4, 4.2, 1.05, 2.7, gran); B(12, 0, 3.7, 4.5, 2.7, 3.0, gran);   /* pedestal del grupo de bronce */
  B(4.3, 0, 0.55, 0.75, 6.3, 7.4, piedra); B(3.75, 0, 0.12, 0.8, 7.4, 8.8, piedra);   /* el sillón de Cervantes */
  const geo = texturizarObra(M.out); const piedraM = new THREE.Mesh(geo, matsObra()); piedraM.castShadow = piedraM.receiveShadow = true; g.add(piedraM);
  // las figuras (de los paquetes de Quaternius, horneadas): Cervantes sentado, cinco figuras en el ático, Don Quijote y Sancho en bronce
  const bronce = new THREE.MeshStandardMaterial({ color: 0x4a3b28, metalness: 0.7, roughness: 0.42 }), piedraF = new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.85 });
  const poner = (G, mat, du, dv, y, giro) => { const m = new THREE.Mesh(G, mat), [x, z] = U(du, dv); m.position.set(x, y0 + y, z); m.rotation.y = -aFrente + Math.PI / 2 + (giro || 0); m.castShadow = true; g.add(m); return m; };
  const SENTADO = { UpperLegL: [-1.45, 0, 0], UpperLegR: [-1.45, 0, 0], LowerLegL: [1.5, 0, 0], LowerLegR: [1.5, 0, 0] }, MONTADO = { UpperLegL: [-0.55, 0, -0.5], UpperLegR: [-0.55, 0, 0.5], LowerLegL: [0.65, 0, 0], LowerLegR: [0.65, 0, 0] };
  Promise.all([cargarGenteQ(), cargarAnimalesQ()]).then(([Gq, Aq]) => { try { const P = cargarGenteQ.r, A = cargarAnimalesQ.r; if (!P || !A || !g.parent) return;
      { const C = hornearQ(P.Male_Suit, 'Idle', 0.3, SENTADO, 3.2); poner(C, piedraF, 4.75, 0, 7.4 - C.userData.cadera + 0.05); }   /* Cervantes, sentado en su sillón mirando al oeste */
      [['Male_LongSleeve', 0], ['Female_Dress', 1.26], ['Male_Shirt', 2.51], ['Female_Casual', 3.77], ['Male_Casual', 5.03]].forEach(([k, a]) => { const r = 2.6; poner(hornearQ(P[k], 'Idle', 0.5, null, 3.0), piedraF, -1 + Math.cos(a) * r, Math.sin(a) * r, 28, a); });   /* los cinco continentes */
      const cab = hornearQ(A.caballo, 'Idle', 0.2, null, 3.3), bur = hornearQ(A.burro, 'Idle', 0.2, null, 2.4);   /* el grupo es casi el doble del natural */
      poner(cab, bronce, 12, -1.8, 3.0); poner(bur, bronce, 11.5, 1.9, 3.0);
      { const Q = hornearQ(P.Male_LongSleeve, 'Idle', 0.2, MONTADO, 3.4); poner(Q, bronce, 11.75, -1.8, 3.0 + 3.3 * 0.66 - Q.userData.cadera); }   /* Don Quijote, alto y flaco, en la grupa de Rocinante */
      { const S = hornearQ(P.Male_Casual, 'Idle', 0.2, MONTADO, 2.8); poner(S, bronce, 11.3, 1.9, 3.0 + 2.4 * 0.66 - S.userData.cadera); }   /* Sancho en su rucio */
      { const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.6, 6), bronce), [x, z] = U(12.3, -2.75); ln.position.set(x, y0 + 7.0, z); ln.rotation.y = -aFrente; ln.rotateZ(0.2); g.add(ln); }   /* la lanza */
    } catch(e) { log('Monumento a Cervantes: ' + e.message); } });
  return g; }
function palacioLinares(aFrente, hL){ const g = new THREE.Group(), M = obraMadrid(), ca = Math.cos(aFrente), sa = Math.sin(aFrente), U = (du, dv) => [du * ca - dv * sa, du * sa + dv * ca];
  const A = 17, Bv = 20, P = [U(-A, -Bv), U(A, -Bv), U(A, Bv), U(-A, Bv)]; let yb = Infinity, yt = -Infinity; for (const [x, z] of P) { yb = Math.min(yb, hL(x, z)); yt = Math.max(yt, hL(x, z)); }
  const crema = tono(0xeadcbc), piedra = tono(0xf2ead8), pizarra = tono(0x3b4148), vid = tono(0x2c3238), H = yt + 19;
  fachadas(M, P, yb, H, crema, vid, 0, { piso: 4.4, paso: 3.4, bajo: 5.2, zocalo: 2.2, colZ: tono(0xd9d0bc), marco: piedra, cornisa: piedra, tejado: pizarra });
  const E = ejeP(P); { const Pm = P.map(q => haciaDentro(q, P, 3.2)); M.lamina(Pm, H + 4.6, pizarra); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = Pm[(i + 1) % P.length], d = Pm[i]; M.quad([a[0], H + 0.9, a[1]], [b[0], H + 0.9, b[1]], [c[0], H + 4.6, c[1]], [d[0], H + 4.6, d[1]], pizarra, [E.cx, H - 5, E.cz]); } }   /* mansarda */
  for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = U(su * (A - 3.6), sv * (Bv - 3.6)); M.caja(x, z, aFrente, 4.0, 4.0, H - 0.5, H + 4.8, crema); M.caja(x, z, aFrente, 4.3, 4.3, H + 4.8, H + 5.4, piedra);   /* torreones */
    M.cupula(x, z, 4.0, H + 5.4, 4.2, pizarra, 16); M.cil(x, z, 0.45, 0.3, H + 9.4, H + 11, piedra, 8, true); M.cil(x, z, 0.12, 0.02, H + 11, H + 12.4, MAD.hierro(), 6, true); }
  { const [x, z] = U(A + 1.6, 0); M.caja(x, z, aFrente, 2.1, 7.2, yb + 5.4, yb + 6.1, piedra); M.caja(x, z, aFrente, 2.4, 7.6, yb - 0.3, yb + 0.25, tono(0xd9d0bc));   /* pórtico y balcón de la planta noble */
    for (const dv of [-5.2, -1.8, 1.8, 5.2]) { const [cx, cz] = U(A + 2.8, dv); M.cil(cx, cz, 0.42, 0.38, yb + 0.1, yb + 5.4, piedra, 10); }
    for (let k = -6; k <= 6; k++) { const [bx, bz] = U(A + 3.0, k * 0.55); M.cil(bx, bz, 0.09, 0.12, yb + 6.1, yb + 7.0, piedra, 6, true); } { const [rx, rz] = U(A + 3.0, 0); M.caja(rx, rz, aFrente, 0.18, 3.6, yb + 7.0, yb + 7.18, piedra); }
    const [fx, fz] = U(A + 0.3, 0); M.caja(fx, fz, aFrente, 0.6, 5.5, H - 1.5, H + 2.6, piedra); M.caja(fx, fz, aFrente, 0.7, 4.2, H + 2.6, H + 3.6, piedra); M.caja(fx, fz, aFrente, 0.7, 2.4, H + 3.6, H + 4.5, piedra); }   /* frontón */
  const me = new THREE.Mesh(texturizarObra(M.out), matsObra()); me.castShadow = me.receiveShadow = true; g.add(me); return g; }
const ED_ESPANA = { lat: 40.424122, lon: -3.710975, plaza: [40.4234, -3.7122] };
const TORRE_MADRID = { lat: 40.424450, lon: -3.712432, plaza: [40.424975, -3.711473] };   /* 22-dic (Carlos: «el edificio alto de Plaza de España sale girado y tapando la carretera hacia Moncloa»): solar del Catastro; «plaza» es sólo el punto que da el giro (fachada a lo largo de la calle) */
const CAPITOL = { lat: 40.420371, lon: -3.706498, callao: [40.42015, -3.70580] };
const TELEFONICA = { lat: 40.420292, lon: -3.701878 };
const LINARES = { lat: 40.419821, lon: -3.692245, giro: 0.17 };
const MAD = { piedra: () => tono(0xe4ddcc), granito: () => tono(0xa9a49a), bronce: () => tono(0x4d4a3f), bronceVerde: () => tono(0x5f7a66), agua: () => tono(0x5f8fa0), aguaClara: () => tono(0x77a5b3), marmol: () => tono(0xeeeae0), hierro: () => tono(0x2f3436), cristal: () => tono(0xdbe8ec), dorado: () => tono(0xc9a64a) };
function obraMadrid(){ const out = { P: [], N: [], C: [], U: [], K: [] };
  const tri = (A, B, Cc, col, ref, uA, uB, uC) => { let nx = (B[1] - A[1]) * (Cc[2] - A[2]) - (B[2] - A[2]) * (Cc[1] - A[1]), ny = (B[2] - A[2]) * (Cc[0] - A[0]) - (B[0] - A[0]) * (Cc[2] - A[2]), nz = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]);
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; let P1 = B, P2 = Cc;
    let U1 = uB, U2 = uC; if (ref) { const mx = (A[0] + B[0] + Cc[0]) / 3 - ref[0], my = (A[1] + B[1] + Cc[1]) / 3 - ref[1], mz = (A[2] + B[2] + Cc[2]) / 3 - ref[2]; if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; P1 = Cc; P2 = B; U1 = uC; U2 = uB; } }
    out.P.push(...A, ...P1, ...P2); for (let k = 0; k < 3; k++) { out.N.push(nx, ny, nz); out.C.push(...col); } if (uA) { out.U.push(...uA, ...U1, ...U2); out.K.push(1); } else { out.U.push(0, 0, 0, 0, 0, 0); out.K.push(0); } };
  /* v361: uv = [u0, u1] marca la ventana (su cristal se pinta con la textura de ventanas, en la columna u0..u1) */
  const quad = (a, b, c, d, col, ref, uv) => { if (uv) { tri(a, b, c, col, ref, [uv[0], 0], [uv[1], 0], [uv[1], 1]); tri(a, c, d, col, ref, [uv[0], 0], [uv[1], 1], [uv[0], 1]); } else { tri(a, b, c, col, ref); tri(a, c, d, col, ref); } };
  /* caja girada: centro (cx, cz), ángulo a (rad, desde el eje x), medias u/v, de y0 a y1 */
  const caja = (cx, cz, a, hu, hv, y0, y1, col, sinTapas) => { const ca = Math.cos(a), sa = Math.sin(a), P = (i, j, k) => [cx + (i ? hu : -hu) * ca - (k ? hv : -hv) * sa, j ? y1 : y0, cz + (i ? hu : -hu) * sa + (k ? hv : -hv) * ca], r = [cx, (y0 + y1) / 2, cz];
    quad(P(0,0,0), P(1,0,0), P(1,1,0), P(0,1,0), col, r); quad(P(0,0,1), P(1,0,1), P(1,1,1), P(0,1,1), col, r); quad(P(0,0,0), P(0,0,1), P(0,1,1), P(0,1,0), col, r); quad(P(1,0,0), P(1,0,1), P(1,1,1), P(1,1,0), col, r);
    if (!sinTapas) { quad(P(0,1,0), P(1,1,0), P(1,1,1), P(0,1,1), col, r); } };
  /* prisma de n lados (columna, tambor, pila): radio r0 abajo y r1 arriba */
  const cil = (cx, cz, r0, r1, y0, y1, col, n, tapa) => { n = n || 8; const r = [cx, (y0 + y1) / 2, cz];
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      quad([cx + Math.cos(a0) * r0, y0, cz + Math.sin(a0) * r0], [cx + Math.cos(a1) * r0, y0, cz + Math.sin(a1) * r0], [cx + Math.cos(a1) * r1, y1, cz + Math.sin(a1) * r1], [cx + Math.cos(a0) * r1, y1, cz + Math.sin(a0) * r1], col, r);
      if (tapa) tri([cx, y1, cz], [cx + Math.cos(a0) * r1, y1, cz + Math.sin(a0) * r1], [cx + Math.cos(a1) * r1, y1, cz + Math.sin(a1) * r1], col, [cx, y0 - 1, cz]); } };
  /* cúpula (media esfera aplastada) */
  const cupula = (cx, cz, R, y0, alto, col, n) => { n = n || 16; const m = 6;
    for (let j = 0; j < m; j++) { const t0 = j / m * Math.PI / 2, t1 = (j + 1) / m * Math.PI / 2;
      for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, p = (a, t) => [cx + Math.cos(a) * Math.cos(t) * R, y0 + Math.sin(t) * alto, cz + Math.sin(a) * Math.cos(t) * R];
        quad(p(a0, t0), p(a1, t0), p(a1, t1), p(a0, t1), col, [cx, y0 - 1, cz]); } } };
  /* lámina horizontal con la forma del polígono (agua, suelo) */
  const lamina = (P, y, col) => { const tr = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [a, b, c] of tr) tri([P[a][0], y, P[a][1]], [P[b][0], y, P[b][1]], [P[c][0], y, P[c][1]], col, [P[a][0], y - 5, P[a][1]]); };
  /* pretil a lo largo de un polígono cerrado: de y0 a y1, ancho e */
  const pretil = (P, y0, y1, e, col) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
      caja((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), L / 2 + e / 2, e / 2, y0, y1, col); } };
  return { out, tri, quad, caja, cil, cupula, lamina, pretil }; }
const tono = (h, v) => { const c = new THREE.Color(h); c.offsetHSL(0, 0, v || 0); return [c.r, c.g, c.b]; };
function fachadas(M, P, yb, H, pared, ventana, alto, opc){ opc = opc || {}; const [cx, cz] = centroP(P), piso = opc.piso || 3.6, paso = opc.paso || 3.3;
  const claro = opc.marco || pared.map(v => Math.min(1, v * 1.12 + 0.03)), relieve = pared.map(v => Math.min(1, v * 1.05 + 0.02)), ref = (y) => [cx, y, cz];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, an = Math.atan2(uz, ux); let nx = uz, nz = -ux;
    if (dentroP((a[0] + b[0]) / 2 + nx * 0.6, (a[1] + b[1]) / 2 + nz * 0.6, P)) { nx = -nx; nz = -nz; }
    const en = (t, e) => [a[0] + ux * t + nx * e, a[1] + uz * t + nz * e];
    M.quad([a[0], yb - 1.5, a[1]], [b[0], yb - 1.5, b[1]], [b[0], H, b[1]], [a[0], H, a[1]], pared, [cx, (yb + H) / 2, cz]);
    if (opc.zocalo) M.quad([a[0] + nx * 0.08, yb - 1, a[1] + nz * 0.08], [b[0] + nx * 0.08, yb - 1, b[1] + nz * 0.08], [b[0] + nx * 0.08, yb + opc.zocalo, b[1] + nz * 0.08], [a[0] + nx * 0.08, yb + opc.zocalo, a[1] + nz * 0.08], opc.colZ || tono(0xa9a49a), [cx, yb, cz]);
    if (L > 4) { const [mx, mz] = en(L / 2, 0.22); M.caja(mx, mz, an, L / 2 + 0.22, 0.24, H - 0.55, H - 0.05, opc.cornisa || claro); const [m2x, m2z] = en(L / 2, 0.1); M.caja(m2x, m2z, an, L / 2 + 0.1, 0.12, H - 0.95, H - 0.55, relieve); }   /* cornisa volada */
    const n = Math.floor(L / paso); if (n < 1) continue; const o = (L - n * paso) / 2, bajo = opc.bajo || piso;
    let nf = 0; for (let f = 0; f * piso + bajo < H - yb - 1.2; f++) nf = f + 1;
    for (let f = 1; f < nf; f++) { const yI = yb + bajo + (f - 1) * piso + 0.35; const [mx, mz] = en(L / 2, 0.08); M.caja(mx, mz, an, L / 2, 0.1, yI - 0.16, yI + 0.14, relieve, true); }   /* imposta */
    if (opc.pilastras !== false && n >= 3 && nf >= 2) for (let k = 0; k <= n; k += 2) { const [px, pz] = en(o + k * paso, 0.1); M.caja(px, pz, an, 0.32, 0.12, yb + bajo + 0.2, H - 0.95, relieve, true); }   /* pilastras */
    for (let f = 0; f < nf; f++) { const y0 = yb + (f === 0 ? 1.0 : bajo + (f - 1) * piso + 0.9), y1 = y0 + (f === 0 ? bajo - 1.4 : piso - 1.5);
      for (let k = 0; k < n; k++) { const t0 = o + k * paso + paso * 0.28, t1 = o + (k + 1) * paso - paso * 0.28, e = 0.03, A = [a[0] + ux * t0 + nx * e, y0, a[1] + uz * t0 + nz * e], B = [a[0] + ux * t1 + nx * e, y0, a[1] + uz * t1 + nz * e], C2 = [B[0], y1, B[2]], D = [A[0], y1, A[2]];
        const vv = ((i * 7 + k * 3 + f * 5) % 4) / 4; M.quad(A, B, C2, D, f === 0 && opc.colBajo ? opc.colBajo : ventana, ref((y0 + y1) / 2), [vv + 0.004, vv + 0.246]);
        const s = 0.2, E = 0.1; for (const [ta, tb] of [[t0 - s, t0], [t1, t1 + s]]) { const p0 = en(ta, E), p1 = en(tb, E); M.quad([p0[0], y0 - 0.02, p0[1]], [p1[0], y0 - 0.02, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], claro, ref((y0 + y1) / 2)); }   /* jambas */
        const [mx, mz] = en((t0 + t1) / 2, 0.12); M.caja(mx, mz, an, (t1 - t0) / 2 + s + 0.08, 0.16, y0 - 0.2, y0 - 0.02, claro);   /* alféizar */
        const [lx, lz] = en((t0 + t1) / 2, 0.1); M.caja(lx, lz, an, (t1 - t0) / 2 + s + 0.12, 0.14, y1, y1 + (opc.marco ? 0.42 : 0.3), claro);   /* dintel */
        if (f === 1 && nf >= 3 && k % 2 === 0) { const [bx, bz] = en((t0 + t1) / 2, 0.45); M.caja(bx, bz, an, (t1 - t0) / 2 + 0.35, 0.45, y0 - 0.38, y0 - 0.2, claro); }   /* balcón del piso noble */
      } } }
  M.pretil(P, H, H + 0.9, 0.7, opc.cornisa || tono(0xe8e2d4)); M.lamina(P, H + 0.05, opc.tejado || tono(0x6f6a62)); }
function texturizarObra(out){ const nT = out.P.length / 9, cls = new Uint8Array(nT), U = new Float32Array(nT * 6), C = out.C.slice(), ESC = [[2.4, 2.4], [1.0, 1.2], [2.0, 2.0]], LAD = [0.40, 0.11, 0.06];
  for (let t = 0; t < nT; t++) { const i9 = t * 9, r = C[i9], g = C[i9 + 1], b = C[i9 + 2], ny = out.N[i9 + 1], lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    let k; if (out.K && out.K[t]) k = 3; else if (r > 1.8 * g && r > 0.12 && g < 0.3) k = 1; else if (g > 0.55 * r && r - b > 0.18) k = 4; else if (lum < 0.13 || (ny > 0.4 && lum < 0.3)) k = 2; else k = lum < 0.2 ? 4 : 0;
    if (k === 4 && lum < 0.06 && Math.abs(r - b) < 0.03) k = 2;   /* hierro, pizarra muy oscura: cubierta */
    cls[t] = k;
    if (k === 3) { for (let j = 0; j < 6; j++) U[t * 6 + j] = out.U[t * 6 + j]; for (let j = 0; j < 9; j++) C[i9 + j] = 1; continue; }
    if (k === 1) for (let j = 0; j < 3; j++) { const o = i9 + j * 3; C[o] = Math.min(1.4, C[o] / LAD[0]) * 0.92; C[o + 1] = Math.min(1.6, C[o + 1] / LAD[1]) * 0.92; C[o + 2] = Math.min(1.8, C[o + 2] / LAD[2]) * 0.92; }
    const nx = out.N[i9], nz = out.N[i9 + 2], [su, sv] = ESC[Math.min(k, 2)] || [2, 2]; const L = Math.hypot(nx, nz) || 1, tx = -nz / L, tz = nx / L;
    for (let j = 0; j < 3; j++) { const x = out.P[i9 + j * 3], y = out.P[i9 + j * 3 + 1], z = out.P[i9 + j * 3 + 2]; if (Math.abs(ny) > 0.7) { U[t * 6 + j * 2] = x / su; U[t * 6 + j * 2 + 1] = z / sv; } else { U[t * 6 + j * 2] = (x * tx + z * tz) / su; U[t * 6 + j * 2 + 1] = y / sv; } } }
  const orden = [], g = new THREE.BufferGeometry(); for (let k = 0; k < 5; k++) for (let t = 0; t < nT; t++) if (cls[t] === k) orden.push(t);
  const Pp = new Float32Array(nT * 9), Nn = new Float32Array(nT * 9), Cc = new Float32Array(nT * 9), Uu = new Float32Array(nT * 6); let ini = 0, kAnt = -1;
  orden.forEach((t, j) => { Pp.set(out.P.slice(t * 9, t * 9 + 9), j * 9); Nn.set(out.N.slice(t * 9, t * 9 + 9), j * 9); Cc.set(C.slice(t * 9, t * 9 + 9), j * 9); Uu.set(U.subarray(t * 6, t * 6 + 6), j * 6);
    if (cls[t] !== kAnt) { if (kAnt >= 0) g.addGroup(ini * 3, (j - ini) * 3, kAnt); ini = j; kAnt = cls[t]; } });
  if (kAnt >= 0) g.addGroup(ini * 3, (orden.length - ini) * 3, kAnt);
  g.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Uu, 2)); g.userData.obra = true; return g; }
function matsObra(){ if (matsObra.m) return matsObra.m; const mk = (c) => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: c ? texObra(c) : null });
  return matsObra.m = [mk('piedra'), mk('ladrillo'), mk('cubierta'), mk('ventana'), mk(null)]; }
async function cargarGenteQ(){ if (cargarGenteQ.r !== undefined) return cargarGenteQ.r;
  try { if (!(window.RECURSOS_SIM && RECURSOS_SIM.genteQ)) await cargarScript('recursos/gente-q.js'); const R = {};
    for (const [k, d] of Object.entries(RECURSOS_SIM.genteQ)) R[k] = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64aBuffer(d.glb), '', ok, mal));
    log('3D: personas de Quaternius: ' + Object.keys(R).length + '.'); return cargarGenteQ.r = R; }
  catch(e) { log('3D: sin personas de Quaternius (' + e.message + ')'); return cargarGenteQ.r = null; } }
async function cargarAnimalesQ(){ if (cargarAnimalesQ.r !== undefined) return cargarAnimalesQ.r;
  try { if (!(window.RECURSOS_SIM && RECURSOS_SIM.animalesQ)) await cargarScript('recursos/animales-q.js'); const R = {};
    for (const [k, d] of Object.entries(RECURSOS_SIM.animalesQ)) R[k] = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64aBuffer(d.glb), '', ok, mal));
    log('3D: animales de Quaternius: ' + Object.keys(R).join(', ') + '.'); return cargarAnimalesQ.r = R; }
  catch(e) { log('3D: sin animales de Quaternius (' + e.message + ')'); return cargarAnimalesQ.r = null; } }
function hornearQ(gl, clip, t, doblar, alto){ const o = clonarConEsqueleto(gl.scene), mez = new THREE.AnimationMixer(o), cl = gl.animations.find(a => a.name === clip) || gl.animations[0]; if (cl) { mez.clipAction(cl).play(); mez.setTime(cl.duration * (t || 0)); }
  if (doblar) o.traverse(b => { if (b.isBone && doblar[b.name]) { const [x, y, z] = doblar[b.name]; b.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); } });
  o.updateMatrixWorld(true); const v = new THREE.Vector3(), L = []; let yCad = null; o.traverse(b => { if (b.isBone && b.name === 'Hips') yCad = b.getWorldPosition(new THREE.Vector3()).y; });
  o.traverse(m => { if (!m.isMesh) return; if (m.isSkinnedMesh) m.skeleton.update(); const g0 = m.geometry, p = g0.attributes.position, pos = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); pos.set([v.x, v.y, v.z], i * 3); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (g0.index) g.setIndex(Array.from(g0.index.array)); g = g.toNonIndexed(); g.computeVertexNormals(); L.push(g); });
  const G = juntarGeos(L); G.computeBoundingBox(); const bb = G.boundingBox, s = alto / (bb.max.y - bb.min.y), c = bb.getCenter(new THREE.Vector3()); G.translate(-c.x, -bb.min.y, -c.z); G.scale(s, s, s); G.computeBoundingBox(); G.userData.cadera = yCad != null ? (yCad - bb.min.y) * s : alto * 0.5; return G; }
function ejeP(P){ const [cx, cz] = centroP(P); let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); } const a = 0.5 * Math.atan2(2 * sxz, sxx - szz), ca = Math.cos(a), sa = Math.sin(a);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [x, z] of P) { const u = (x - cx) * ca + (z - cz) * sa, v = -(x - cx) * sa + (z - cz) * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  return { a, cx: cx + ((u0 + u1) / 2) * ca - ((v0 + v1) / 2) * sa, cz: cz + ((u0 + u1) / 2) * sa + ((v0 + v1) / 2) * ca, L: (u1 - u0) / 2, W: (v1 - v0) / 2 }; }
function haciaDentro(p, P, d){ const [cx, cz] = centroP(P), L = Math.hypot(cx - p[0], cz - p[1]) || 1; return [p[0] + (cx - p[0]) / L * d, p[1] + (cz - p[1]) / L * d]; }
function centroP(P){ let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; }
function dentroP(x, z, P){ let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (((a[1] > z) !== (b[1] > z)) && (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; }
function texObra(cual){ texObra.t = texObra.t || {}; if (texObra.t[cual]) return texObra.t[cual]; let a = 99 + cual.length * 17; const R = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const t = textura(cual === 'ventana' ? 512 : 512, cual === 'ventana' ? 256 : 512, (g, w, hh) => {
    if (cual === 'piedra') { g.fillStyle = '#f3f2ef'; g.fillRect(0, 0, w, hh); const fil = 4, alto = hh / fil, largo = w / 2;
      for (let r = 0; r < fil; r++) for (let c = -1; c < 3; c++) { const x = c * largo + (r % 2) * largo / 2, v = 222 + Math.floor(R() * 30); g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x + 2, r * alto + 2, largo - 4, alto - 4);
        for (let k = 0; k < 140; k++) { const q = v - 14 + Math.floor(R() * 26); g.fillStyle = `rgba(${q},${q},${q - 4},0.5)`; g.fillRect(x + R() * largo, r * alto + R() * alto, 1 + R() * 3, 1 + R() * 2); }
        const gr = g.createLinearGradient(0, r * alto, 0, (r + 1) * alto); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.07)'); g.fillStyle = gr; g.fillRect(x + 2, r * alto + 2, largo - 4, alto - 4); }
      g.fillStyle = 'rgba(120,118,112,0.55)'; for (let r = 0; r <= fil; r++) g.fillRect(0, r * alto - 1, w, 2); for (let r = 0; r < fil; r++) for (let c = -1; c < 3; c++) g.fillRect(c * largo + (r % 2) * largo / 2 - 1, r * alto, 2, alto); }
    else if (cual === 'ladrillo') { g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, w, hh); const fil = 16, alto = hh / fil, largo = w / 4;
      for (let r = 0; r < fil; r++) for (let c = -1; c < 5; c++) { const x = c * largo + (r % 2) * largo / 2, k = R(), base = k < 0.12 ? [140, 62, 44] : k < 0.25 ? [196, 104, 74] : [172, 84, 60], d = Math.floor(R() * 22) - 11;
        g.fillStyle = `rgb(${base[0] + d},${base[1] + d},${base[2] + d})`; g.fillRect(x + 3, r * alto + 3, largo - 5, alto - 5); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 3, (r + 1) * alto - 4, largo - 5, 2); } }
    else if (cual === 'cubierta') { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, hh); const fil = 8, alto = hh / fil, n = 8, an = w / n;
      for (let r = fil; r >= -1; r--) for (let c = -1; c <= n; c++) { const x = c * an + (r % 2) * an / 2, v = 200 + Math.floor(R() * 45); g.fillStyle = `rgb(${v},${v},${v + 4})`; g.beginPath(); g.moveTo(x, r * alto); g.lineTo(x + an, r * alto); g.lineTo(x + an, r * alto + alto * 0.7); g.quadraticCurveTo(x + an, r * alto + alto * 1.15, x + an / 2, r * alto + alto * 1.15); g.quadraticCurveTo(x, r * alto + alto * 1.15, x, r * alto + alto * 0.7); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,60,64,0.5)'; g.lineWidth = 2; g.stroke(); } }
    else if (cual === 'ventana') { const cw = w / 4;
      for (let v = 0; v < 4; v++) { const x0 = v * cw, gr = g.createLinearGradient(x0, hh, x0 + cw, 0); gr.addColorStop(0, '#27323b'); gr.addColorStop(0.55, '#3d505e'); gr.addColorStop(0.62, '#8ea3b0'); gr.addColorStop(0.7, '#465a68'); gr.addColorStop(1, '#5b7080'); g.fillStyle = gr; g.fillRect(x0, 0, cw, hh);
        if (v === 1) { g.fillStyle = 'rgba(236,226,206,0.85)'; g.fillRect(x0 + 10, 10, cw / 2 - 12, hh * 0.55); g.fillRect(x0 + cw / 2 + 2, 10, cw / 2 - 12, hh * 0.55); }   /* visillos */
        if (v === 2) { g.fillStyle = 'rgba(118,62,52,0.6)'; g.fillRect(x0 + 10, 10, cw * 0.22, hh - 20); g.fillRect(x0 + cw * 0.78 - 10, 10, cw * 0.22, hh - 20); }   /* cortinas recogidas */
        if (v === 3) { g.fillStyle = '#b8ab92'; g.fillRect(x0 + 10, 10, cw - 20, hh * 0.38); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 14; y < hh * 0.38; y += 7) g.fillRect(x0 + 10, y, cw - 20, 1); }   /* persiana */
        g.fillStyle = '#ece6d8'; g.fillRect(x0, 0, cw, 9); g.fillRect(x0, hh - 9, cw, 9); g.fillRect(x0, 0, 9, hh); g.fillRect(x0 + cw - 9, 0, 9, hh); g.fillRect(x0 + cw / 2 - 3, 0, 6, hh); g.fillRect(x0, hh * 0.3 - 3, cw, 6);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 + 9, 9, cw - 18, 3); g.fillRect(x0 + 9, 9, 3, hh - 18); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return texObra.t[cual] = t; }
function cargarScript(src){ return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = /^recursos\//.test(src) && window.SIM_VER && !/[?&]v=/.test(src) ? src + (src.includes('?') ? '&' : '?') + 'v=' + window.SIM_VER : src; s.onload = ok; s.onerror = () => { if (/[?&]v=/.test(s.src) && !/[?&]v=/.test(src)) { const s2 = document.createElement('script'); s2.src = src + (src.includes('?') ? '&' : '?') + 'r=' + Date.now(); s2.onload = ok; s2.onerror = () => mal(new Error('no se pudo cargar ' + src + ' (ni con número de versión ni sin él)')); document.head.appendChild(s2); } else mal(new Error('no se pudo cargar ' + src)); }; document.head.appendChild(s); }); }
function b64aBuffer(s){ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
function clonarConEsqueleto(src){
  const deSrc = new Map(), aClon = new Map(), clon = src.clone();
  const par = (a, b, f) => { f(a, b); for (let i = 0; i < a.children.length; i++) par(a.children[i], b.children[i], f); };
  par(src, clon, (a, b) => { deSrc.set(b, a); aClon.set(a, b); });
  clon.traverse(n => { if (!n.isSkinnedMesh) return; const s = deSrc.get(n), huesos = s.skeleton.bones;
    n.skeleton = s.skeleton.clone(); n.bindMatrix.copy(s.bindMatrix); n.skeleton.bones = huesos.map(h => aClon.get(h)); n.bind(n.skeleton, n.bindMatrix); });
  return clon;
}
function juntarGeos(L){ L = L.filter(g => { const a = g.getAttribute('position').array; for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) return false; return true; }); if (!L.length) return new THREE.BufferGeometry();   /* v339: una pieza con coordenadas inválidas ya no se lleva por delante a todo el barrio */
  const nombres = Object.keys(L[0].attributes).filter(n => L.every(g => g.getAttribute(n))), out = new THREE.BufferGeometry();
  for (const n of nombres) { const sz = L[0].getAttribute(n).itemSize; let t = 0; for (const g of L) t += g.getAttribute(n).array.length; const A = new Float32Array(t); let o = 0; for (const g of L) { A.set(g.getAttribute(n).array, o); o += g.getAttribute(n).array.length; } out.setAttribute(n, new THREE.BufferAttribute(A, sz)); }
  out.computeBoundingSphere(); return out; }
function textura(ancho, alto, pintar){ const c = document.createElement('canvas'); c.width = ancho; c.height = alto; pintar(c.getContext('2d'), ancho, alto); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }