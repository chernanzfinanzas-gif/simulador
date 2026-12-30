/* 6-dic: modelos de los «hitos» del simulador viejo (index limpia v399), copiados tal cual con lo que usan por dentro; al final, su colocación en el motor nuevo */
function geoAcueducto(pts, hS, enCarretera){
  const P = [], N = [], C = [];
  const col = (h, v) => { const c = new THREE.Color(h); c.offsetHSL(0, 0, v || 0); return [c.r, c.g, c.b]; };
  const caja = (cx, cz, ux, uz, a0, a1, w, y0, y1, k) => {   /* caja orientada: a lo largo de (ux,uz) de a0 a a1, ancho w, de y0 a y1 */
    const vx = -uz, vz = ux, Q = (a, b, y) => [cx + ux * a + vx * b, y, cz + uz * a + vz * b], h = w / 2;
    const v = [Q(a0, -h, y0), Q(a1, -h, y0), Q(a1, h, y0), Q(a0, h, y0), Q(a0, -h, y1), Q(a1, -h, y1), Q(a1, h, y1), Q(a0, h, y1)];
    const F = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]];
    for (const f of F) { const a = v[f[0]], b = v[f[1]], c = v[f[2]], d = v[f[3]];
      let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
      P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) { N.push(nx, ny, nz); C.push(...k); } } };
  // recorrido continuo en metros
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const Lt = S[S.length - 1], en = d => { let i = 1; while (i < pts.length - 1 && S[i] < d) i++; const a = pts[i - 1], b = pts[i], l = S[i] - S[i - 1] || 1, t = Math.max(0, Math.min(1, (d - S[i - 1]) / l));
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l }; };
  const dA = S[ACU_AZOGUEJO], g0 = hS(pts[0].x, pts[0].z), yA = hS(pts[ACU_AZOGUEJO].x, pts[ACU_AZOGUEJO].z) + 28.5, y0c = Math.max(g0 + 0.8, yA + dA * 0.0095);
  const canal = d => d <= dA ? y0c + (yA - y0c) * d / dA : yA - (d - dA) * 0.004;   /* cota de la coronación */
  const PASO = 6.4, piedra = 0x9a9080, n = Math.floor(Lt / PASO);
  const pilas = [];
  let fase = 0; { let bd = Infinity, bD = 0; for (let d = 0; d < Lt; d += 1) { const q = en(d), e = enCarretera(q.x, q.z, true); if (e < bd) { bd = e; bD = d; } } if (bd < 6) fase = ((bD - PASO / 2) % PASO + PASO) % PASO; }   /* v237: la carretera cruza por el centro de un arco */
  for (let k = 0; fase + k * PASO <= Lt; k++) { const d = fase + k * PASO, q = en(d), g = hS(q.x, q.z), H = canal(d) - g; pilas.push({ d, ...q, g, H, fuera: enCarretera(q.x, q.z) }); }
  let ok = 0;
  for (let k = 0; k < pilas.length; k++) { const p = pilas[k], top = canal(p.d), sh = ((k * 7919) % 13) / 13 * 0.08 - 0.04, kP = col(piedra, sh), kO = col(piedra, sh - 0.07);
    // coronación: canal (specus) de piedra a todo lo largo, también sobre los huecos
    caja(p.x, p.z, p.ux, p.uz, -PASO / 2, PASO / 2, 2.5, top - 1.9, top, kP); caja(p.x, p.z, p.ux, p.uz, -PASO / 2, PASO / 2, 2.75, top - 2.35, top - 1.9, kO);
    if (p.H < 2.6) { caja(p.x, p.z, p.ux, p.uz, -PASO / 2, PASO / 2, 2.4, p.g - 0.6, top - 1.9, kP); continue; }   /* arranque: muro bajo macizo */
    const dos = p.H > 17, y1 = dos ? top - 2.35 - 8.2 : null;   /* piso alto de ~8 m */
    if (!p.fuera) {
      if (dos) { caja(p.x, p.z, p.ux, p.uz, -1.2, 1.2, 3.0, p.g - 0.6, y1, kP); caja(p.x, p.z, p.ux, p.uz, -1.4, 1.4, 3.3, y1, y1 + 0.55, kO);   /* imposta */
        caja(p.x, p.z, p.ux, p.uz, -0.9, 0.9, 2.4, y1 + 0.55, top - 2.35, kP); }
      else caja(p.x, p.z, p.ux, p.uz, -1.15, 1.15, 2.6, p.g - 0.6, top - 2.35, kP);
      ok++; }
    // arcos: el hueco hasta la pila siguiente (o más allá si hay que saltar la carretera)
    let j = k + 1; while (j < pilas.length && pilas[j].fuera) j++;
    if (p.fuera || j >= pilas.length) continue;
    const q2 = pilas[j], tramo = (aI, aF, yTope, yMin, wd) => {   /* v237: enjuta con intradós semicircular liso (caras delantera y trasera + intradós) */
      const ab = aF - aI, r = ab / 2, ys = Math.max(yMin, yTope - r - 0.9), nR = 14, vx = -p.uz, vz = p.ux, Q = (u, y, sg) => [p.x + p.ux * u + vx * sg * wd / 2, y, p.z + p.uz * u + vz * sg * wd / 2];
      const arc = u => Math.min(yTope - 0.05, ys + Math.sqrt(Math.max(0, r * r - (u - aI - r) * (u - aI - r))));
      const cara = (A, B, Cc, Dd, n) => { P.push(...A, ...B, ...Cc, ...A, ...Cc, ...Dd); for (let i = 0; i < 6; i++) { N.push(...n); C.push(...kP); } };
      for (let s = 0; s < nR; s++) { const u0 = aI + ab * s / nR, u1 = aI + ab * (s + 1) / nR, y0 = arc(u0), y1 = arc(u1);
        for (const sg of [-1, 1]) { const n = [vx * sg, 0, vz * sg]; if (sg > 0) cara(Q(u0, y0, sg), Q(u1, y1, sg), Q(u1, yTope, sg), Q(u0, yTope, sg), n); else cara(Q(u1, y1, sg), Q(u0, y0, sg), Q(u0, yTope, sg), Q(u1, yTope, sg), n); }
        const tx = u1 - u0, ty = y1 - y0, tl = Math.hypot(tx, ty) || 1, nyy = -tx / tl, nu = ty / tl;   /* normal hacia abajo/dentro del arco */
        cara(Q(u1, y1, -1), Q(u1, y1, 1), Q(u0, y0, 1), Q(u0, y0, -1), [p.ux * nu, nyy, p.uz * nu]); }
      if (ys > yMin + 0.05) { caja(p.x, p.z, p.ux, p.uz, aI, aI + 0.01, wd, yMin, ys, kP); } };
    const span = (j - k) * PASO;
    if (dos) { tramo(0.9, span - 0.9, top - 2.35, y1 + 0.55, 2.4); tramo(1.2, span - 1.2, y1, p.g + 2.5, 3.0); }
    else tramo(1.15, span - 1.15, top - 2.35, p.g + 2.5, 2.6);
  }
  // hornacina del Azoguejo, en las dos caras del piso alto
  { const q = en(dA), y = canal(dA) - 2.35 - 8.2 + 0.55, kN = col(0x6f675b), kH = col(0x2a2622);
    for (const sg of [-1, 1]) { const ox = -q.uz * sg * 1.35, oz = q.ux * sg * 1.35; caja(q.x + ox, q.z + oz, q.ux, q.uz, -1.1, 1.1, 0.5, y + 0.3, y + 4.4, kN); caja(q.x + ox * 1.2, q.z + oz * 1.2, q.ux, q.uz, -0.7, 0.7, 0.2, y + 0.8, y + 3.6, kH); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  /* v339 (Carlos: «podemos dar textura al acueducto»): sillares de granito; la textura va por metros (5 m de lado), en las caras verticales a lo largo de la cara y en las horizontales en planta */
  { const U = new Float32Array(P.length / 3 * 2), S5 = 5; for (let i = 0, j = 0; i < P.length; i += 3, j += 2) { const nx = N[i], ny = N[i + 1], nz = N[i + 2], x = P[i], y = P[i + 1], z = P[i + 2];
      if (Math.abs(ny) > 0.7) { U[j] = x / S5; U[j + 1] = z / S5; } else { const L = Math.hypot(nx, nz) || 1, tx = nz / L, tz = -nx / L; U[j] = (x * tx + z * tz) / S5; U[j + 1] = y / S5; } }
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
  return { g, pilas: ok, largo: Lt, alto: yA - hS(pts[ACU_AZOGUEJO].x, pts[ACU_AZOGUEJO].z) };
}
function matGranitoAcu(){ if (TEX_EDIF._granAcu) return TEX_EDIF._granAcu;   /* v339: sillares de granito del acueducto, a hueso (sin mortero), con juntas oscuras y manchas de líquenes */
  const t = texEdif('granitoAcu', 256, 256, (g, w, h) => { let a = 4091; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.fillStyle = '#5e574d'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) { let x = -R() * 40; while (x < w) { const bw = 46 + R() * 40, v = R() * 34 - 17, k = R(); const c = k < 0.12 ? [232 + v, 214 + v, 178 + v] : k < 0.2 ? [196 + v, 196 + v, 190 + v] : [226 + v, 220 + v, 206 + v];
        g.fillStyle = 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; const xx = Math.max(0, x + 1.2), x1 = Math.min(w, x + bw - 1.2); g.fillRect(xx, r * 32 + 1.4, x1 - xx, 29.2);
        if (x + bw > w) { g.fillRect(0, r * 32 + 1.4, x + bw - w - 1.2, 29.2); }
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(xx, r * 32 + 1.4, x1 - xx, 3); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(xx, r * 32 + 27, x1 - xx, 3.6); x += bw; } }
    for (let k = 0; k < 5200; k++) { const v = R() < 0.5 ? 40 : 250; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 10) + ',' + (R() * 0.13) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(' + (R() < 0.5 ? '70,72,58' : '150,140,96') + ',' + (0.05 + R() * 0.08) + ')'; g.beginPath(); g.arc(R() * w, R() * h, 4 + R() * 14, 0, 6.283); g.fill(); } });
  return TEX_EDIF._granAcu = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
function geoCastillo(P, patio, drop){ const out = { P: [], N: [], C: [] }, piedra = tono(0xc8b38a), osc = tono(0xc8b38a, -0.08), H = 14, h0 = -drop;
  // muro: la planta entera hasta H, el patio como hueco (las caras del patio miran hacia dentro)
  const sh = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))); if (patio && patio.length > 2) sh.holes.push(new THREE.Path(patio.map(([x, z]) => new THREE.Vector2(x, -z))));
  const ex = new THREE.ExtrudeGeometry(sh, { depth: H + drop, bevelEnabled: false }); ex.rotateX(-Math.PI / 2); ex.translate(0, h0, 0); const ng = ex.toNonIndexed(); ng.computeVertexNormals();
  const pa = ng.getAttribute('position').array, na = ng.getAttribute('normal').array; for (let i = 0; i < pa.length; i += 3) { out.P.push(pa[i], pa[i + 1], pa[i + 2]); out.N.push(na[i], na[i + 1], na[i + 2]); out.C.push(...(pa[i + 1] > H - 0.5 ? osc : piedra)); }
  // almenas por todo el borde
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let d = 0.8; d < L - 0.5; d += 2.2) { const t = d / L; geoCaja(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.1, 0.9, H, H + 1.3, ang, piedra, out); } }
  // torres redondas en las cuatro esquinas (los puntos más alejados en cada diagonal)
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, esq = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) esq.push(P.reduce((m, p) => (p[0] - cx) * sx + (p[1] - cz) * sz > (m[0] - cx) * sx + (m[1] - cz) * sz ? p : m, P[0]));
  for (const [x, z] of esq) { geoCilindro(x, z, 3.6, h0, H + 4, piedra, out, 18); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; geoCaja(x + 3.2 * Math.cos(a), z + 3.2 * Math.sin(a), 0.9, 0.9, H + 4, H + 5.4, a, piedra, out); }
    geoCilindro(x, z, 1.2, H + 4, H + 6.2, osc, out, 10); }   /* el remate de bolas de las torres */
  // torre del homenaje: cuadrada, en el lado este, con torrecillas en las esquinas
  const e = P.reduce((m, p) => p[0] > m[0] ? p : m, P[0]), kx = (e[0] + cx) / 2 + 4, kz = cz; geoCaja(kx, kz, 13, 13, h0, H + 10, 0, piedra, out);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) geoCilindro(kx + sx * 6.5, kz + sz * 6.5, 1.8, H + 6, H + 13, piedra, out, 12);
  for (let k = -5; k <= 5; k += 2.5) for (const [dx, dz, an] of [[k, -6.5, 0], [k, 6.5, 0], [-6.5, k, Math.PI / 2], [6.5, k, Math.PI / 2]]) geoCaja(kx + dx, kz + dz, 1.1, 0.9, H + 10, H + 11.3, an, piedra, out);
  // portada: un arco oscuro en el lado oeste
  const o = P.reduce((m, p) => p[0] < m[0] ? p : m, P[0]); geoCaja(o[0] - 0.3, cz, 0.6, 4, 0, 6, 0, tono(0x2a241c), out);
  return geoFin(out); }
function geoEstadio(P, drop){ const out = { P: [], N: [], C: [] };
  // eje largo por la dispersión de la planta; el cuenco es una elipse del 82 % del solar
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length; let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), ca = Math.cos(ang), sa = Math.sin(ang); let A = 0, B = 0; for (const [x, z] of P) { const u = (x - cx) * ca + (z - cz) * sa, v = -(x - cx) * sa + (z - cz) * ca; A = Math.max(A, Math.abs(u)); B = Math.max(B, Math.abs(v)); }
  A *= 0.82; B *= 0.82; const n = 64, pt = (f, t, y) => { const u = A * f * Math.cos(t), v = B * f * Math.sin(t); return [cx + u * ca - v * sa, y, cz + u * sa + v * ca]; };
  const tri = (a, b, c, col) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1;
    out.P.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { out.N.push(nx / L, ny / L, nz / L); out.C.push(...col); } };
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  const verde = tono(0x3f8f3a), rojo = tono(0xb32a2a), rojo2 = tono(0xb32a2a, 0.08), gris = tono(0x9aa0a6), blanco = tono(0xf2f2f0), hormigon = tono(0xc9c9c4);
  const H = 32;
  for (let i = 0; i < n; i++) { const t0 = i * 2 * Math.PI / n, t1 = (i + 1) * 2 * Math.PI / n;
    // césped (elipse de 0,42) y anillo de pista hasta las gradas
    tri(pt(0, t0, 0.2), pt(0.42, t1, 0.2), pt(0.42, t0, 0.2), verde);
    quad(pt(0.42, t0, 0.2), pt(0.42, t1, 0.2), pt(0.5, t1, 0.2), pt(0.5, t0, 0.2), gris);
    // gradas: dos anfiteatros (graderío bajo y alto)
    quad(pt(0.5, t0, 1), pt(0.5, t1, 1), pt(0.74, t1, 15), pt(0.74, t0, 15), i % 2 ? rojo : rojo2);
    quad(pt(0.74, t0, 15), pt(0.74, t1, 15), pt(0.77, t1, 15), pt(0.77, t0, 15), hormigon);
    quad(pt(0.77, t0, 15), pt(0.77, t1, 15), pt(0.98, t1, H - 2), pt(0.98, t0, H - 2), i % 2 ? rojo2 : rojo);
    // fachada exterior
    /* v247: fachada por bandas: zócalo de hormigón, vestíbulo acristalado, paneles claros con costillas y franja roja arriba */
    quad(pt(1, t1, -drop), pt(1, t0, -drop), pt(1, t0, 5), pt(1, t1, 5), hormigon);
    quad(pt(1.003, t1, 5), pt(1.003, t0, 5), pt(1.003, t0, 10), pt(1.003, t1, 10), tono(0x2f4656, i % 3 ? 0 : 0.06));
    quad(pt(1, t1, 10), pt(1, t0, 10), pt(1, t0, H - 3.5), pt(1, t1, H - 3.5), i % 2 ? tono(0xdfe1e2) : tono(0xcfd2d4));
    quad(pt(1.004, t1, H - 3.5), pt(1.004, t0, H - 3.5), pt(1.004, t0, H), pt(1.004, t1, H), rojo);
    { quad(pt(1.012, t0, 5), pt(1.0125, t0 + 0.012, 5), pt(1.0125, t0 + 0.012, H - 3.5), pt(1.012, t0, H - 3.5), blanco); }   /* costilla */
    quad(pt(0.98, t0, H - 2), pt(0.98, t1, H - 2), pt(1, t1, H), pt(1, t0, H), hormigon);
    // cubierta blanca ondulada: del borde exterior hacia dentro, más alta en los lados largos
    const ola = t => H + 12 + 6 * Math.abs(Math.sin(t)) + 1.5 * Math.sin(t * 8);
    quad(pt(1.02, t0, ola(t0) - 4), pt(1.02, t1, ola(t1) - 4), pt(0.6, t1, ola(t1)), pt(0.6, t0, ola(t0)), blanco);
    { const n0 = out.N.length; quad(pt(0.6, t0, ola(t0) - 0.6), pt(0.6, t1, ola(t1) - 0.6), pt(1.02, t1, ola(t1) - 4.6), pt(1.02, t0, ola(t0) - 4.6), tono(0xeef0f1));
      /* v247: la cara de abajo de la cubierta salía verdosa (la luz le llegaba solo del suelo): su normal mira al campo, de lado */
      const c0 = pt(0, (t0 + t1) / 2, 0), r0 = pt(1, (t0 + t1) / 2, 0), dx = c0[0] - r0[0], dz = c0[2] - r0[2], L = Math.hypot(dx, dz) || 1; for (let k = n0; k < out.N.length; k += 3) { out.N[k] = dx / L * 0.8; out.N[k + 1] = -0.2; out.N[k + 2] = dz / L * 0.8; } }
    if (i % 4 === 0) { const a = pt(1.0, t0, 0), b = pt(1.02, t0, ola(t0) - 4); geoCilindro(a[0], a[2], 0.9, -drop, b[1], tono(0xe8e8e6), out, 8); } }   /* pilares de la cubierta */
  return geoFin(out); }
function geoArcoMedinaceli(P){ let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += x * x; szz += z * z; sxz += x * z; } const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), O = obraLocal(ang);
  const piedra = tono(0xfbf3e6), piedra2 = tono(0xe9dcc6), oscura = tono(0xf1e6d2), L = 13.2, Wd = 2.2, H = 8.1;
  const cen = curvaArco(-2.7, 2.7, 3.6, 2.7, 16), izq = curvaArco(-5.55, -3.65, 2.65, 0.95, 10), der = curvaArco(3.65, 5.55, 2.65, 0.95, 10);
  const huecos = [cen, izq, der].map(a => a.map(([u, y]) => [u, Math.max(y, 0)]));
  for (const sg of [-1, 1]) O.cara(sg * Wd / 2, [[-L / 2, -0.6], [L / 2, -0.6], [L / 2, H], [-L / 2, H]], huecos, piedra, sg);
  for (const a of [cen, izq, der]) for (let k = 0; k < a.length - 1; k++) { const [ua, ya] = a[k], [ub, yb] = a[k + 1]; if (Math.hypot(ub - ua, yb - ya) < 1e-3) continue; const um = (ua + ub) / 2, c = (a[0][0] + a[a.length - 1][0]) / 2;
    O.quad([ua, ya, -Wd / 2], [ub, yb, -Wd / 2], [ub, yb, Wd / 2], [ua, ya, Wd / 2], piedra2, [c, Math.max(ya, yb) - 5, 0]); }   /* intradós y jambas */
  for (const sg of [-1, 1]) O.quad([sg * L / 2, -0.6, -Wd / 2], [sg * L / 2, -0.6, Wd / 2], [sg * L / 2, H, Wd / 2], [sg * L / 2, H, -Wd / 2], piedra, [0, H / 2, 0]);   /* testeros */
  O.caja(-L / 2, L / 2, H - 0.01, H, -Wd / 2, Wd / 2, piedra);
  O.caja(-L / 2 - 0.25, L / 2 + 0.25, H - 0.55, H - 0.15, -Wd / 2 - 0.25, Wd / 2 + 0.25, piedra2);   /* cornisa */
  O.caja(-L / 2 - 0.12, L / 2 + 0.12, H - 1.75, H - 1.5, -Wd / 2 - 0.12, Wd / 2 + 0.12, piedra2);   /* moldura bajo el ático */
  for (const [u0, u1] of [[-L / 2 - 0.08, -2.75], [2.75, L / 2 + 0.08]]) O.caja(u0, u1, 3.5, 3.72, -Wd / 2 - 0.08, Wd / 2 + 0.08, piedra2);   /* impostas del arco central */
  for (const u of [-6.35, -3.15, 3.15, 6.35]) for (const sv of [-1, 1]) O.caja(u - 0.28, u + 0.28, -0.6, H - 1.75, sv * Wd / 2 - (sv > 0 ? 0 : 0.1), sv * Wd / 2 + (sv > 0 ? 0.1 : 0), oscura);   /* pilastras planas */
  for (const sv of [-1, 1]) for (const u of [-4.6, 4.6]) O.caja(u - 1.1, u + 1.1, 4.4, 5.9, sv * Wd / 2 - (sv > 0 ? 0 : 0.05), sv * Wd / 2 + (sv > 0 ? 0.05 : 0), oscura);   /* hornacinas (marcas de los relieves perdidos) */
  return geoFin(O.out); }
function geoPuertaSanVicente(P){ let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += x * x; szz += z * z; sxz += x * z; } const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), O = obraLocal(ang), ca = Math.cos(ang), sa = Math.sin(ang);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [x, z] of P) { const u = x * ca + z * sa, v = -x * sa + z * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const Lt = Math.max(16, Math.min(28, u1 - u0)), D = Math.max(1.6, Math.min(3, (v1 - v0) / 2)), Lc = 11, H = 12.5, H2 = 8.5, vo = sa >= 0 ? 1 : -1;   /* vo: el lado de poniente (fuera de la ciudad) */
  const cal = MAD.piedra(), cal2 = tono(0xd9d1bf), gran = MAD.granito(), osc = tono(0x9a9384);   /* los tonos de Alcalá: más cálidos, texturizarObra los toma por pintura lisa */
  const arco = curvaArco(-2.6, 2.6, 5.0, 2.6, 18).map(([u, y]) => [u, Math.max(y, 0)]), uP = Lc / 2 + (Lt / 2 - Lc / 2) / 2, post = s => [[s * uP - 0.9, 0], [s * uP - 0.9, 3.4], [s * uP + 0.9, 3.4], [s * uP + 0.9, 0]], huecos = [arco, post(-1), post(1)];
  const cont = [[-Lt / 2, -1], [Lt / 2, -1], [Lt / 2, H2], [Lc / 2, H2], [Lc / 2, H], [-Lc / 2, H], [-Lc / 2, H2], [-Lt / 2, H2]];
  for (const sg of [-1, 1]) O.cara(sg * D, cont, huecos, cal, sg);
  for (const hq of huecos) { const um = (hq[0][0] + hq[hq.length - 1][0]) / 2; for (let k = 0; k < hq.length - 1; k++) { const [ua, ya] = hq[k], [ub, yb] = hq[k + 1]; if (Math.hypot(ub - ua, yb - ya) < 1e-3) continue; O.quad([ua, ya, -D], [ub, yb, -D], [ub, yb, D], [ua, ya, D], cal2, [um, 2, 0]); } }   /* jambas e intradós */
  for (const s of [-1, 1]) { O.quad([s * Lt / 2, -1, -D], [s * Lt / 2, -1, D], [s * Lt / 2, H2, D], [s * Lt / 2, H2, -D], cal, [0, H2 / 2, 0]); O.quad([s * Lc / 2, H2, -D], [s * Lc / 2, H2, D], [s * Lc / 2, H, D], [s * Lc / 2, H, -D], cal, [0, H2, 0]);   /* costados */
    O.caja(s > 0 ? Lc / 2 : -Lt / 2, s > 0 ? Lt / 2 : -Lc / 2, H2 - 0.01, H2, -D, D, cal);   /* techo de las alas */
    O.caja(s > 0 ? Lc / 2 : -Lt / 2 - 0.2, s > 0 ? Lt / 2 + 0.2 : -Lc / 2, H2 - 0.6, H2 - 0.2, -D - 0.25, D + 0.25, cal2);   /* cornisa de las alas */
    O.caja(s * uP - 1.2, s * uP + 1.2, 3.4, 3.8, -D - 0.12, D + 0.12, cal2); O.caja(s * uP - 1.05, s * uP + 1.05, 3.8, 4.0, -D - 0.06, D + 0.06, cal2); }   /* dintel de los postigos */
  O.caja(-Lc / 2, Lc / 2, H - 0.01, H, -D, D, cal); O.caja(-Lt / 2 - 0.15, Lt / 2 + 0.15, -1, 1.1, -D - 0.15, D + 0.15, gran);   /* techo central y zócalo de granito */
  O.caja(-Lc / 2 - 0.3, Lc / 2 + 0.3, H - 0.8, H - 0.3, -D - 0.35, D + 0.35, cal2);   /* cornisa central */
  for (const s of [-1, 1]) for (const sg of [-1, 1]) O.caja(s > 0 ? 2.6 : -3.4, s > 0 ? 3.4 : -2.6, 4.85, 5.15, sg > 0 ? D : -D - 0.1, sg > 0 ? D + 0.1 : -D, cal2);   /* impostas del arco, sólo en las jambas */
  for (const sg of [-1, 1]) O.caja(-2.3, 2.3, H - 3.3, H - 1.9, sg > 0 ? D : -D - 0.08, sg > 0 ? D + 0.08 : -D, osc);   /* cartela de la inscripción */
  const vC = vo * (D + 0.6);   /* columnas dóricas por fuera, con su entablamento; pilastras por dentro */
  for (const u of [-3.7, 3.7]) { for (let k = 0; k < 12; k++) { const a0 = k / 12 * Math.PI * 2, a1 = (k + 1) / 12 * Math.PI * 2, r = 0.45; O.quad([u + Math.cos(a0) * r, 1.1, vC + Math.sin(a0) * r], [u + Math.cos(a1) * r, 1.1, vC + Math.sin(a1) * r], [u + Math.cos(a1) * r, H - 1.7, vC + Math.sin(a1) * r], [u + Math.cos(a0) * r, H - 1.7, vC + Math.sin(a0) * r], cal, [u, 5, vC]); }
    O.caja(u - 0.65, u + 0.65, 1.1, 1.5, Math.min(vo * D, vo * (D + 1.25)), Math.max(vo * D, vo * (D + 1.25)), cal2); O.caja(u - 0.65, u + 0.65, H - 2.0, H - 1.7, Math.min(vo * D, vo * (D + 1.25)), Math.max(vo * D, vo * (D + 1.25)), cal2);   /* basa y capitel */
    O.caja(u - 0.45, u + 0.45, 1.1, H - 1.7, Math.min(-vo * D, -vo * (D + 0.3)), Math.max(-vo * D, -vo * (D + 0.3)), cal2); }   /* pilastras */
  O.caja(-4.6, 4.6, H - 1.7, H - 0.8, Math.min(vo * D, vo * (D + 1.3)), Math.max(vo * D, vo * (D + 1.3)), cal2);   /* entablamento sobre las columnas */
  for (let k = -4; k <= 4; k += 2) O.caja(k * 0.95 - 0.15, k * 0.95 + 0.15, H - 1.55, H - 0.95, vo > 0 ? D + 1.3 : -D - 1.36, vo > 0 ? D + 1.36 : -D - 1.3, osc);   /* triglifos */
  for (const sg of [-1, 1]) { const v = sg * (D + 0.05); O.tri([-Lc / 2 - 0.2, H - 0.3, v], [Lc / 2 + 0.2, H - 0.3, v], [0, H + 2.6, v], cal, [0, H + 1, 0]); }   /* frontón */
  O.quad([-Lc / 2 - 0.2, H - 0.3, -D - 0.05], [0, H + 2.6, -D - 0.05], [0, H + 2.6, D + 0.05], [-Lc / 2 - 0.2, H - 0.3, D + 0.05], cal2, [0, H, 0]); O.quad([Lc / 2 + 0.2, H - 0.3, -D - 0.05], [0, H + 2.6, -D - 0.05], [0, H + 2.6, D + 0.05], [Lc / 2 + 0.2, H - 0.3, D + 0.05], cal2, [0, H, 0]);
  O.caja(-0.9, 0.9, H + 2.3, H + 3.1, -0.7, 0.7, cal2); O.caja(-0.55, 0.55, H + 3.1, H + 4.4, -0.45, 0.45, cal); O.caja(-0.35, 0.35, H + 4.4, H + 5.0, -0.3, 0.3, cal);   /* trofeo militar: peana, coraza y yelmo */
  for (const [du, dy] of [[-1.0, 0.4], [1.0, 0.4], [-0.7, 1.1], [0.7, 1.1]]) O.caja(du - 0.06, du + 0.06, H + 3.0, H + 4.6 + dy, -0.06, 0.06, cal2);   /* lanzas y banderas */
  for (const s of [-1, 1]) O.caja(s * 1.1 - 0.5, s * 1.1 + 0.5, H + 3.9, H + 4.7, -0.04, 0.04, cal2);
  return texturizarObra(O.out); }
function geoPuerta(P){ let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += x * x; szz += z * z; sxz += x * z; } const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), O = obraLocal(ang);
  const piedra = tono(0xc9c0ae), piedra2 = tono(0xc9c0ae, -0.07), osc = tono(0x3a3630), L = 13, Wd = 3.6, H = 11, arc = curvaArco(-2.6, 2.6, 4.6, 2.6, 14);
  for (const sg of [-1, 1]) O.cara(sg * Wd / 2, [[-L / 2, -1], [L / 2, -1], [L / 2, H], [-L / 2, H]], [arc.map(([u, y]) => [u, y === 0 ? -0.01 : y]).map(([u, y]) => [u, Math.max(y, 0)])], piedra, sg);
  for (let k = 1; k < arc.length - 2; k++) { const [ua, ya] = arc[k], [ub, yb] = arc[k + 1]; O.quad([ua, ya, -Wd / 2], [ub, yb, -Wd / 2], [ub, yb, Wd / 2], [ua, ya, Wd / 2], piedra2, [(ua + ub) / 2, ya - 3, 0]); }
  for (const sg of [-1, 1]) for (const sv of [-1, 1]) for (const u of [3.4, 5.6]) O.caja(sg * u - 0.45, sg * u + 0.45, -1, H - 1.4, sv * Wd / 2 - (sv > 0 ? 0 : 0.35), sv * Wd / 2 + (sv > 0 ? 0.35 : 0), piedra2);   /* pilastras */
  O.caja(-L / 2 - 0.3, L / 2 + 0.3, H - 1.4, H - 0.5, -Wd / 2 - 0.45, Wd / 2 + 0.45, piedra2); O.caja(-L / 2, L / 2, -1, -0.99 + 0.02, -Wd / 2, Wd / 2, piedra2);
  O.caja(-L / 2 + 0.2, L / 2 - 0.2, H, H + 0.01, -Wd / 2, Wd / 2, piedra); O.caja(-3, 3, H - 0.5, H + 2.6, -Wd / 2 + 0.2, Wd / 2 - 0.2, piedra);   /* ático */
  for (const sv of [-1, 1]) O.caja(-1.1, 1.1, H - 0.2, H + 2.2, sv * (Wd / 2 - 0.2) - 0.08, sv * (Wd / 2 - 0.2) + 0.08, tono(0x8a7f6c));   /* escudo */
  for (const u of [-5.6, -3.4, 3.4, 5.6]) { O.caja(u - 0.25, u + 0.25, H - 0.5, H + 0.8, -0.25, 0.25, piedra); O.caja(u - 0.12, u + 0.12, H + 0.8, H + 1.6, -0.12, 0.12, tono(0xd8ae5a)); }   /* remates */
  return geoFin(O.out); }
function geoPuente(P, o){ // P planta local; o = { arcos, estilo, alto, drop, eje }
  let ang = o.eje; if (ang == null) { let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += x * x; szz += z * z; sxz += x * z; } ang = 0.5 * Math.atan2(2 * sxz, sxx - szz); }
  const ca = Math.cos(ang), sa = Math.sin(ang); let L = 0, Wb = 0; for (const [x, z] of P) { L = Math.max(L, Math.abs(x * ca + z * sa)); Wb = Math.max(Wb, Math.abs(-x * sa + z * ca)); }
  const E = o.estilo, Wd = E === 'rey' ? Math.min(Wb * 2 * 0.55, 14) : Math.min(Wb * 2 * 0.5, 18), H = o.alto, d = o.drop, O = obraLocal(ang), v2 = Wd / 2;
  const piedra = tono(E === 'segovia' ? 0xb9b2a4 : E === 'rey' ? 0xc4bdb0 : 0xbfb6a5), piedra2 = tono(E === 'segovia' ? 0xb9b2a4 : 0xbfb6a5, -0.06), intr = tono(0x9e978b), oscuro = tono(0x3b3833);
  // tramo con arcos: en el de Toledo los arcos van en el centro y los extremos son rampas macizas
  const Larc = E === 'toledo' ? L * 2 * 0.42 : E === 'rey' ? L * 2 * 0.75 : L * 2 * 0.86, n = o.arcos || 5, pila = E === 'rey' ? Larc / n * 0.22 : Larc / n * 0.27, luz = Larc / n - pila;
  const yArr = Math.max(0.8, H * (E === 'rey' ? 0.35 : 0.28)), fle = E === 'rey' ? luz * 0.22 : luz / 2, huecos = [];
  for (let i = 0; i < n; i++) { const u0 = -Larc / 2 + pila / 2 + i * (luz + pila), u1 = u0 + luz; if (yArr + Math.min(fle, luz / 2) > H - 1.2) continue; huecos.push(curvaArco(u0, u1, yArr, fle, 14)); }
  const cont = [[-L, -d], [L, -d], [L, H], [-L, H]];
  for (const sg of [-1, 1]) O.cara(sg * v2, sg > 0 ? cont : cont, huecos, piedra, sg * 1);
  // intradós de cada arco
  for (const h of huecos) for (let k = 1; k < h.length - 2; k++) { const [ua, ya] = h[k], [ub, yb] = h[k + 1]; O.quad([ua, ya, -v2], [ub, yb, -v2], [ub, yb, v2], [ua, ya, v2], intr, [(ua + ub) / 2, ya - 5, 0]); }
  // tablero, pretiles y cornisa
  O.quad([-L, H, -v2], [L, H, -v2], [L, H, v2], [-L, H, v2], tono(0x8d8a84), [0, H - 5, 0]);
  for (const sg of [-1, 1]) { O.caja(-L, L, H - 0.6, H - 0.25, sg * v2 - (sg > 0 ? 0 : 0.35), sg * v2 + (sg > 0 ? 0.35 : 0), piedra2);   /* cornisa */
    if (E === 'toledo') { const vv = sg * (v2 - 0.25); O.caja(-L, L, H, H + 0.25, vv - 0.25, vv + 0.25, piedra2); O.caja(-L, L, H + 0.95, H + 1.2, vv - 0.28, vv + 0.28, piedra2);
      for (let u = -L + 0.3; u < L; u += 0.42) O.caja(u - 0.09, u + 0.09, H + 0.25, H + 0.95, vv - 0.09, vv + 0.09, piedra); for (let u = -L; u <= L; u += 6.5) O.caja(u - 0.35, u + 0.35, H, H + 1.35, vv - 0.35, vv + 0.35, piedra2); }
    else { const vv = sg * (v2 - 0.3); O.caja(-L, L, H, H + 1.1, vv - 0.3, vv + 0.3, piedra);
      if (E === 'segovia') for (const u of [-L + 0.6, L - 0.6]) { O.caja(u - 0.6, u + 0.6, H, H + 2.0, vv - 0.6, vv + 0.6, piedra2); O.caja(u - 0.4, u + 0.4, H + 2.0, H + 2.8, vv - 0.4, vv + 0.4, piedra); } } }
  // tajamares (aguas arriba y abajo) en cada pila, con su sombrerete
  for (let i = 1; i < n; i++) { const uc = -Larc / 2 + i * (luz + pila), hT = yArr + Math.min(fle, luz / 2) * 0.6;
    for (const sg of [-1, 1]) { const a = [uc - pila / 2, -d, sg * v2], b = [uc + pila / 2, -d, sg * v2], c = [uc, -d, sg * (v2 + pila * 0.8)], at = [uc - pila / 2, hT, sg * v2], bt = [uc + pila / 2, hT, sg * v2], ct = [uc, hT, sg * (v2 + pila * 0.8)], ref = [uc, hT / 2, sg * v2];
      O.quad(a, c, ct, at, piedra2, ref); O.quad(c, b, bt, ct, piedra2, ref); O.tri(at, ct, [uc, hT + pila * 0.6, sg * v2], piedra, ref); O.tri(ct, bt, [uc, hT + pila * 0.6, sg * v2], piedra, ref);
      // templetes del de Toledo, sobre la pila central: San Isidro y Santa María de la Cabeza
      if (E === 'toledo' && i === Math.floor(n / 2)) { const v0 = sg * v2, v1 = sg * (v2 + 3.2), vm = Math.min(v0, v1), vM = Math.max(v0, v1); O.caja(uc - 2.2, uc + 2.2, H - 0.6, H + 6.5, vm, vM, piedra);
        O.caja(uc - 1.1, uc + 1.1, H + 0.6, H + 5.2, sg > 0 ? vM - 0.05 : vm - 0.01, sg > 0 ? vM + 0.01 : vm + 0.05, oscuro); O.caja(uc - 0.35, uc + 0.35, H + 0.9, H + 3.6, (vm + vM) / 2 - 0.3, (vm + vM) / 2 + 0.3, tono(0x8e8679));
        O.tri([uc - 2.4, H + 6.5, vm - 0.2], [uc + 2.4, H + 6.5, vm - 0.2], [uc, H + 9.5, (vm + vM) / 2], piedra2, [uc, H + 6, (vm + vM) / 2]); O.tri([uc + 2.4, H + 6.5, vM + 0.2], [uc - 2.4, H + 6.5, vM + 0.2], [uc, H + 9.5, (vm + vM) / 2], piedra2, [uc, H + 6, (vm + vM) / 2]);
        O.tri([uc - 2.4, H + 6.5, vM + 0.2], [uc - 2.4, H + 6.5, vm - 0.2], [uc, H + 9.5, (vm + vM) / 2], piedra2, [uc, H + 6, (vm + vM) / 2]); O.tri([uc + 2.4, H + 6.5, vm - 0.2], [uc + 2.4, H + 6.5, vM + 0.2], [uc, H + 9.5, (vm + vM) / 2], piedra2, [uc, H + 6, (vm + vM) / 2]); } } }
  // frentes de los extremos
  for (const sg of [-1, 1]) O.quad([sg * L, -d, -v2], [sg * L, -d, v2], [sg * L, H, v2], [sg * L, H, -v2], piedra, [0, H / 2, 0]);
  return geoFin(O.out); }
function geoMuralla(lineas, hR){ const O = obraLocal(0), piedra = tono(0xb59f7f), piedra2 = tono(0xa58f70), H = 8, e = 2.4; let k = 0;
  for (const L of lineas) { let acc = 0;
    for (let i = 1; i < L.length; i++) { const [x1, z1] = L[i - 1], [x2, z2] = L[i], len = Math.hypot(x2 - x1, z2 - z1); if (len < 0.3) continue; const n = Math.max(1, Math.ceil(len / 3)), ux = (x2 - x1) / len, uz = (z2 - z1) / len, px = -uz * e / 2, pz = ux * e / 2;
      for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n, xa = x1 + (x2 - x1) * a, za = z1 + (z2 - z1) * a, xb = x1 + (x2 - x1) * b, zb = z1 + (z2 - z1) * b, ya = hR(xa, za), yb = hR(xb, zb), y0 = Math.min(ya, yb) - 1.5, top = (ya + yb) / 2 + H, col = (k++ % 3) ? piedra : piedra2;
        const A = [xa + px, za + pz], B = [xb + px, zb + pz], Cc = [xb - px, zb - pz], D = [xa - px, za - pz], ref = [(xa + xb) / 2, top - 3, (za + zb) / 2];
        O.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], top, B[1]], [A[0], top, A[1]], col, ref); O.quad([Cc[0], y0, Cc[1]], [D[0], y0, D[1]], [D[0], top, D[1]], [Cc[0], top, Cc[1]], col, ref);
        O.quad([A[0], top, A[1]], [B[0], top, B[1]], [Cc[0], top, Cc[1]], [D[0], top, D[1]], piedra2, [ref[0], top - 2, ref[2]]);
        // almenas a los dos lados del adarve
        for (const sg of [-1, 1]) { const mx = (xa + xb) / 2 + sg * px * 0.8, mz = (za + zb) / 2 + sg * pz * 0.8; O.caja(mx - 0.55, mx + 0.55, top, top + 1.3, mz - 0.35, mz + 0.35, piedra); } }
      // cubos (torres semicirculares) cada ~35 m
      acc += len; if (acc > 35 || i === 1) { acc = acc > 35 ? 0 : acc; const tx = x1, tz = z1, y = hR(tx, tz); for (let s2 = 0; s2 < 10; s2++) { const a0 = s2 / 10 * Math.PI * 2, a1 = (s2 + 1) / 10 * Math.PI * 2, r = 3.4;
          O.quad([tx + Math.cos(a0) * r, y - 1.5, tz + Math.sin(a0) * r], [tx + Math.cos(a1) * r, y - 1.5, tz + Math.sin(a1) * r], [tx + Math.cos(a1) * r, y + H + 2, tz + Math.sin(a1) * r], [tx + Math.cos(a0) * r, y + H + 2, tz + Math.sin(a0) * r], piedra2, [tx, y + H / 2, tz]);
          O.tri([tx, y + H + 2, tz], [tx + Math.cos(a0) * r, y + H + 2, tz + Math.sin(a0) * r], [tx + Math.cos(a1) * r, y + H + 2, tz + Math.sin(a1) * r], piedra, [tx, y, tz]);
          if (s2 % 2) { const am = (a0 + a1) / 2; O.caja(tx + Math.cos(am) * (r - 0.4) - 0.5, tx + Math.cos(am) * (r - 0.4) + 0.5, y + H + 2, y + H + 3.2, tz + Math.sin(am) * (r - 0.4) - 0.5, tz + Math.sin(am) * (r - 0.4) + 0.5, piedra); } } } } }
  return geoFin(O.out); }
function geoPlazaMayor(P, hR){ const O = obraLocal(0); let cx = 0, cz = 0; for (const [x, z] of P) { cx += x; cz += z; } cx /= P.length; cz /= P.length;
  const ref = [cx, 0, cz], revoco = [tono(0xe9dcc0), tono(0xf0e6d2), tono(0xe3cfa8), tono(0xebe0c9)], madera = tono(0x3f5f3a), madera2 = tono(0x2f4a2c), teja = tono(0xa4553b), soportal = tono(0xc9bba0), osc = tono(0x2a2520); let k = 0;
  // casas en el borde de la plaza: fachada hacia dentro, 3 plantas; en cada planta, galería corrida de madera (los «claros» de Chinchón)
  for (let i = 0; i < P.length; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % P.length], len = Math.hypot(x2 - x1, z2 - z1); if (len < 1.5) continue;
    let nx = -(z2 - z1) / len, nz = (x2 - x1) / len; if (nx * (cx - (x1 + x2) / 2) + nz * (cz - (z1 + z2) / 2) > 0) { nx = -nx; nz = -nz; }   /* n: hacia fuera de la plaza */
    const nCasas = Math.max(1, Math.round(len / 6));
    for (let j = 0; j < nCasas; j++) { const a = j / nCasas, b = (j + 1) / nCasas, xa = x1 + (x2 - x1) * a, za = z1 + (z2 - z1) * a, xb = x1 + (x2 - x1) * b, zb = z1 + (z2 - z1) * b, y = Math.min(hR(xa, za), hR(xb, zb)), H = 9.5 + ((k * 7) % 3) * 0.6, col = revoco[k++ % 4], F = 9;
      const A = [xa, za], B = [xb, zb], Ba = [xb + nx * F, zb + nz * F], Aa = [xa + nx * F, za + nz * F], rf = [(xa + xb) / 2 + nx * F / 2, y + H / 2, (za + zb) / 2 + nz * F / 2];
      O.quad([A[0], y - 2, A[1]], [B[0], y - 2, B[1]], [B[0], y + H, B[1]], [A[0], y + H, A[1]], col, rf); for (const [U, V] of [[B, Ba], [Ba, Aa], [Aa, A]]) O.quad([U[0], y - 2, U[1]], [V[0], y - 2, V[1]], [V[0], y + H, V[1]], [U[0], y + H, U[1]], col, rf);
      O.quad([A[0] - nx * 0.6, y + H, A[1] - nz * 0.6], [B[0] - nx * 0.6, y + H, B[1] - nz * 0.6], [Ba[0], y + H + 2.4, Ba[1]], [Aa[0], y + H + 2.4, Aa[1]], teja, [rf[0], y, rf[2]]);
      // soportal en planta baja: pies derechos y hueco oscuro
      const fx = (u, off) => [xa + (xb - xa) * u - nx * off, za + (zb - za) * u - nz * off];
      for (let u = 0; u <= 1.001; u += 0.25) { const [px, pz] = fx(u, 1.6); O.caja(px - 0.15, px + 0.15, y, y + 3.2, pz - 0.15, pz + 0.15, madera2); }
      O.quad([A[0] - nx * 0.02, y, A[1] - nz * 0.02], [B[0] - nx * 0.02, y, B[1] - nz * 0.02], [B[0] - nx * 0.02, y + 2.9, B[1] - nz * 0.02], [A[0] - nx * 0.02, y + 2.9, A[1] - nz * 0.02], osc, [rf[0], y, rf[2]]);
      // galerías de la 1.ª y 2.ª planta: balcón corrido verde con pies y barandilla
      for (const yy of [y + 3.4, y + 6.4]) { const [p1x, p1z] = fx(0, 1.6), [p2x, p2z] = fx(1, 1.6);
        O.quad([xa - nx * 0.02, yy, za - nz * 0.02], [p1x, yy, p1z], [p2x, yy, p2z], [xb - nx * 0.02, yy, zb - nz * 0.02], madera, [rf[0], yy - 3, rf[2]]);
        O.quad([p1x, yy, p1z], [p2x, yy, p2z], [p2x, yy + 1.0, p2z], [p1x, yy + 1.0, p1z], madera2, [rf[0], yy, rf[2]]);
        for (let u = 0; u <= 1.001; u += 1 / 6) { const [px, pz] = fx(u, 1.55); O.caja(px - 0.06, px + 0.06, yy + 1.0, yy + 2.9, pz - 0.06, pz + 0.06, madera); }
        O.quad([xa - nx * 0.03, yy + 0.2, za - nz * 0.03], [xb - nx * 0.03, yy + 0.2, zb - nz * 0.03], [xb - nx * 0.03, yy + 2.4, zb - nz * 0.03], [xa - nx * 0.03, yy + 2.4, za - nz * 0.03], tono(0x4a3a2c), [rf[0], yy, rf[2]]); } } }
  return geoFin(O.out); }
function geoTorreReloj(P, hR){ let cx = 0, cz = 0; for (const [x, z] of P) { cx += x; cz += z; } cx /= P.length; cz /= P.length; let r = 0; for (const [x, z] of P) r = Math.max(r, Math.hypot(x - cx, z - cz));
  const a = Math.max(3.2, Math.min(5.5, r * 0.72)), O = obraLocal(0), y = hR(cx, cz), piedra = tono(0xc8b48e), piedra2 = tono(0xb59f7a), osc = tono(0x2a2520), H = 24;
  O.caja(cx - a, cx + a, y - 2, y + H, cz - a, cz + a, piedra); O.caja(cx - a - 0.2, cx + a + 0.2, y + H - 6.2, y + H - 5.8, cz - a - 0.2, cz + a + 0.2, piedra2); O.caja(cx - a - 0.25, cx + a + 0.25, y + H - 0.4, y + H, cz - a - 0.25, cz + a + 0.25, piedra2);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const fx = cx + dx * (a + 0.02), fz = cz + dz * (a + 0.02), w = a * 0.4, ux = dz, uz = -dx;
    O.caja(Math.min(fx - ux * w, fx + ux * w) - (dx ? 0.04 : 0), Math.max(fx - ux * w, fx + ux * w) + (dx ? 0.04 : 0), y + H - 5.2, y + H - 1.2, Math.min(fz - uz * w, fz + uz * w) - (dz ? 0.04 : 0), Math.max(fz - uz * w, fz + uz * w) + (dz ? 0.04 : 0), osc);   /* vanos del campanario */
    const rc = a * 0.38, ccy = y + H - 9; for (let s2 = 0; s2 < 16; s2++) { const t0 = s2 / 16 * Math.PI * 2, t1 = (s2 + 1) / 16 * Math.PI * 2, P0 = [fx + ux * Math.cos(t0) * rc + dx * 0.06, ccy + Math.sin(t0) * rc, fz + uz * Math.cos(t0) * rc + dz * 0.06], P1 = [fx + ux * Math.cos(t1) * rc + dx * 0.06, ccy + Math.sin(t1) * rc, fz + uz * Math.cos(t1) * rc + dz * 0.06];
      O.tri([fx + dx * 0.06, ccy, fz + dz * 0.06], P0, P1, tono(0xf2efe6), [cx, ccy, cz]); } }   /* esfera del reloj */
  // chapitel de pizarra con bola y veleta
  const top = y + H, ap = [cx, top + a * 2.6, cz], c4 = [[cx - a, top, cz - a], [cx + a, top, cz - a], [cx + a, top, cz + a], [cx - a, top, cz + a]];
  for (let i = 0; i < 4; i++) O.tri(c4[i], c4[(i + 1) % 4], ap, tono(0x4a5058), [cx, top, cz]); O.caja(cx - 0.06, cx + 0.06, ap[1], ap[1] + 2.2, cz - 0.06, cz + 0.06, tono(0x2a2a2a)); O.caja(cx - 0.25, cx + 0.25, ap[1] + 0.3, ap[1] + 0.8, cz - 0.25, cz + 0.25, tono(0xd8ae5a));
  return geoFin(O.out); }
function geoRuinas(o){ const O = obraLocal((o.rumbo || 0) * Math.PI / 180), L = o.largo || 30, W = o.ancho || 22, e = 1.8, d = o.drop || 1; let sem = 9137; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
  const muro = (u0, v0, u1, v1) => { const Lm = Math.hypot(u1 - u0, v1 - v0), n = Math.max(2, Math.round(Lm / 1.6)), du = (u1 - u0) / n, dv = (v1 - v0) / n;
    for (let k = 0; k < n; k++) { const h = rnd() < 0.18 ? 0.4 + rnd() * 0.6 : 2.5 + rnd() * 5.5; if (rnd() < 0.08) continue; const ua = u0 + du * k, va = v0 + dv * k, col = tono(0xb8ae9a, (rnd() - 0.5) * 0.08);
      O.caja(Math.min(ua, ua + du) - (dv ? e / 2 : 0), Math.max(ua, ua + du) + (dv ? e / 2 : 0), -d, h, Math.min(va, va + dv) - (du ? e / 2 : 0), Math.max(va, va + dv) + (du ? e / 2 : 0), col); } };
  muro(-L / 2, -W / 2, L / 2, -W / 2); muro(L / 2, -W / 2, L / 2, W / 2); muro(L / 2, W / 2, -L / 2, W / 2); muro(-L / 2, W / 2, -L / 2, -W / 2);
  // torreón medio caído en una esquina y piedras sueltas
  O.caja(-L / 2 - 1, -L / 2 + 5, -d, 8.5, -W / 2 - 1, -W / 2 + 5, tono(0xafa591)); O.caja(-L / 2 - 1, -L / 2 + 2.5, 8.5, 10.5, -W / 2 - 1, -W / 2 + 5, tono(0xafa591, -0.03));
  for (let k = 0; k < 26; k++) { const u = (rnd() - 0.5) * (L + 8), v = (rnd() - 0.5) * (W + 8), s = 0.3 + rnd() * 0.7; O.caja(u - s, u + s, -0.2, s * 0.8, v - s * 0.8, v + s * 0.8, tono(0xa89e8a, (rnd() - 0.5) * 0.1)); }
  return geoFin(O.out); }
function geoCocheras(Rc, V, Nv, drop){ const out = { P: [], N: [], C: [] }, flat = (pts, y, col) => { const tr = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [a, b, c] of tr) { out.P.push(pts[a][0], y, pts[a][1], pts[c][0], y, pts[c][1], pts[b][0], y, pts[b][1]); for (let k = 0; k < 3; k++) { out.N.push(0, 1, 0); out.C.push(...col); } } };
  const cinta = (x1, z1, x2, z2, w, y, col) => { const L = Math.hypot(x2 - x1, z2 - z1) || 1, nx = -(z2 - z1) / L * w / 2, nz = (x2 - x1) / L * w / 2;
    out.P.push(x1 + nx, y, z1 + nz, x2 - nx, y, z2 - nz, x1 - nx, y, z1 - nz, x1 + nx, y, z1 + nz, x2 + nx, y, z2 + nz, x2 - nx, y, z2 - nz); for (let k = 0; k < 6; k++) { out.N.push(0, 1, 0); out.C.push(...col); } };
  const grava = tono(0x8b8378), balasto = tono(0x6d675f), traviesa = tono(0x8f8c86), carril = tono(0xa7abb0), oxido = tono(0x6b4a36);
  if (Rc.length > 2) { const R2 = Rc.slice(); if (THREE.ShapeUtils.isClockWise(R2.map(([x, z]) => new THREE.Vector2(x, z)))) R2.reverse(); flat(R2, 0.05, grava); }
  const largas = [];
  for (const v of V) { const P = v.p; let acc = 0;
    for (let i = 1; i < P.length; i++) { const [x1, z1] = P[i - 1], [x2, z2] = P[i], L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.05) continue; const ux = (x2 - x1) / L, uz = (z2 - z1) / L, px = -uz, pz = ux;
      cinta(x1, z1, x2, z2, 3.0, 0.12, balasto);
      for (let d = (2 - acc % 2); d < L; d += 2) { const x = x1 + ux * d, z = z1 + uz * d; cinta(x - px * 1.25, z - pz * 1.25, x + px * 1.25, z + pz * 1.25, 0.26, 0.18, traviesa); }
      for (const sg of [-0.72, 0.72]) { cinta(x1 + px * sg, z1 + pz * sg, x2 + px * sg, z2 + pz * sg, 0.07, 0.3, carril); cinta(x1 + px * (sg * 1.05), z1 + pz * (sg * 1.05), x2 + px * (sg * 1.05), z2 + pz * (sg * 1.05), 0.03, 0.24, oxido); }
      acc += L; }
    if (!v.c && acc > 125) largas.push({ P, acc }); }
  // naves y talleres: muros de panel claro con zócalo, ventanal corrido y cubierta gris; las de «roof» son marquesinas sobre pilares
  for (const n of Nv) { let Q = n.p.slice(); if (Q.length > 3 && Math.hypot(Q[0][0] - Q[Q.length - 1][0], Q[0][1] - Q[Q.length - 1][1]) < 0.1) Q.pop(); if (Q.length < 3) continue;
    if (THREE.ShapeUtils.isClockWise(Q.map(([x, z]) => new THREE.Vector2(x, z)))) Q.reverse(); Q = Q.slice().reverse();   /* el orden que espera geoPrisma (caras hacia fuera) */
    const H = n.tipo === 'roof' ? 6.5 : Math.max(6, (n.n || 1) * (n.tipo === 'warehouse' || n.tipo === 'industrial' ? 5 : 4.2));
    if (n.tipo === 'roof') { for (let i = 0; i < Q.length; i++) geoCilindro(Q[i][0], Q[i][1], 0.25, -drop, H, tono(0x9aa0a6), out, 6);
      const Qr = Q.slice().reverse(); flat(Qr, H, tono(0x7d8288)); continue; }
    geoPrisma(Q, -drop, 1.2, tono(0xb9b4aa), out); geoPrisma(Q, 1.2, H - 1.6, tono(0xd6d3cb, ((n.p.length * 7) % 5) * 0.01), out); geoPrisma(Q, H - 1.6, H - 0.7, tono(0x9fb1bd), out); geoPrisma(Q, H - 0.7, H, tono(0xc7c4bc), out);
    const Qr = Q.slice().reverse(); flat(Qr, H, tono(0x80868b)); }
  // trenes de la línea 7 (blancos, franja naranja, ventanas oscuras), de 6 coches, en las vías largas al aire libre
  largas.sort((a, b) => b.acc - a.acc); let nT = 0;
  for (const v of largas) { if (nT >= 7) break; if ((v.P.length * 13 + nT) % 3 === 0) continue; nT++;
    const P = v.P, S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const en = d => { let i = 1; while (i < P.length - 1 && S[i] < d) i++; const a = P[i - 1], b = P[i], l = S[i] - S[i - 1] || 1, t = (d - S[i - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    const d0 = 8 + ((nT * 37) % 20);
    for (let k = 0; k < 6; k++) { const da = d0 + k * 18.2, db = da + 17.6; if (db > S[S.length - 1] - 3) break; const A = en(da), B = en(db), cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2, ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      geoCaja(cx, cz, 17.4, 1.3, 0.35, 0.95, ang, tono(0x2a2d31), out);   /* bogies y bastidor */
      geoCaja(cx, cz, 17.6, 2.35, 0.95, 1.55, ang, tono(0xeeeeec), out); geoCaja(cx, cz, 17.62, 2.37, 1.55, 1.8, ang, tono(0xF89B11), out);
      geoCaja(cx, cz, 17.6, 2.35, 1.8, 2.05, ang, tono(0xeeeeec), out); geoCaja(cx, cz, 17.0, 2.37, 2.05, 2.85, ang, tono(0x2b3640), out); geoCaja(cx, cz, 17.6, 2.35, 2.85, 3.35, ang, tono(0xe4e4e2), out);
      geoCaja(cx, cz, 16.5, 1.6, 3.35, 3.55, ang, tono(0xb8bcc0), out);   /* techo con los equipos */
      if (k === 0 || k === 5) { const e = k === 0 ? A : B; geoCaja(e[0] * 0.97 + cx * 0.03, e[1] * 0.97 + cz * 0.03, 0.4, 2.0, 1.9, 2.95, ang, tono(0x1c2229), out); } } }
  return geoFin(out); }
/* 22-dic (Carlos: «veo problemas en el suelo de Madrid Río»): praderas y asfaltos de los hitos con textura (foto del césped del jardín y grano de asfalto con parches), en vez de color plano */
/* 23-dic: grava de la estación y hormigón de los patios del polígono (segovia-estacion.js) */ const MEXP = {}; function matExplanada(q) { if (MEXP[q]) return MEXP[q]; let t; if (q === 'grava') t = new THREE.TextureLoader().load('recursos/suelos/gravilla.jpg?v=1'); else { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#9c9992'; g.fillRect(0, 0, 512, 512); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512, R = 20 + r() * 70, G = g.createRadialGradient(x, y, 0, x, y, R), o = r() < .5; G.addColorStop(0, o ? 'rgba(70,68,64,.16)' : 'rgba(205,200,190,.16)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, 512, 512); } for (let i = 0; i < 9000; i++) { const v = 110 + r() * 80; g.fillStyle = `rgba(${v},${v},${v - 5},.4)`; g.fillRect(r() * 512, r() * 512, 1.6, 1.6); } g.strokeStyle = 'rgba(70,68,64,.55)'; g.lineWidth = 1.5; for (const k of [0, 256]) { g.beginPath(); g.moveTo(k + .7, 0); g.lineTo(k + .7, 512); g.moveTo(0, k + .7); g.lineTo(512, k + .7); g.stroke(); } t = new THREE.CanvasTexture(c); }
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = q === 'grava' ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.anisotropy = 8; return MEXP[q] = new THREE.MeshLambertMaterial({ vertexColors: true, map: t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); }
let MSUE22 = {}; function matSuelo22(ces) { if (MSUE22[ces]) return MSUE22[ces]; let t; if (ces) t = new THREE.TextureLoader().load('recursos/jardin/cesped.jpg'); else { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#5f6063'; g.fillRect(0, 0, 256, 256); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { const v = 62 + r() * 62; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(r() * 256, r() * 256, 1.6, 1.6); } g.strokeStyle = 'rgba(30,30,32,.5)'; g.lineWidth = 1.2; for (let k = 0; k < 0 /* 30-dic P191: sin garabatos */; k++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); } t = new THREE.CanvasTexture(c); }
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; MSUE22[ces] = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: ces ? -1 : -1.7, polygonOffsetUnits: ces ? -2 : -7 });
  /* 30-dic P191 (Carlos: «mejora el césped»): en Madrid, el mismo césped que el terreno de alrededor */ if (ces) { MSUE22[ces].onBeforeCompile = sh => { const P = window.C5 && C5.PASTO; if (!P) return; sh.vertexShader = 'varying vec3 vWpC;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWpC = (modelMatrix * vec4(transformed, 1.0)).xyz;'); sh.fragmentShader = 'varying vec3 vWpC;\n' + P + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, pastoM(vWpC.xz), 0.94 * (1.0 - smoothstep(11000.0, 13000.0, distance(vWpC.xz, vec2(44998.0, -44325.0)))));'); }; MSUE22[ces].customProgramCacheKey = () => 'cesped191' + !!(window.C5 && C5.PASTO); } return MSUE22[ces]; }
/* 24-dic (Carlos: «miraría el pulir los pavimentos urbanos»): la losa junto a la calzada se quedaba 15-40 cm por encima (tomaba el punto más alto de su alrededor, que era la propia calle cuesta arriba) y debajo se veía un hueco negro.
   Ahora, en el borde va 10 cm sobre la calzada y en 3 m pasa a la altura de antes. zc: calzada; e: distancia a su borde; v: la de antes; own: el suelo de ese punto */
function alBorde(zc, e, v, own, t){ const B = Math.min(t + 0.6, Math.max(t, v - 0.15)), A = Math.min(zc + 0.6, Math.max(zc + 0.1, own + 0.04)); if (window.LOSA_AL_BORDE === false) return B; let k = Math.max(0, Math.min(1, (e - 0.6) / 2.8)); k = k * k * (3 - 2 * k); return A * (1 - k) + B * k; }
/* 24-dic (Carlos: «soluciona lo de la puerta»): la losa cogía el punto más alto de su alrededor + 24 cm y se abombaba contra las fachadas (medido en Segovia: tapaba puertas en 649 de 6.180 puntos; el suelo de los datos, en 63).
   Ahora cada nudo va al suelo de los datos (que casa con las plantas bajas), 14 cm por encima y solo lo que haga falta para que no asome un bulto entre nudos; dentro de una casa, el suelo de fuera; junto a la calzada, 10 cm sobre ella.
   X, Y del mundo; S(X, Y): suelo; ruta(X, −Y): calzada. Devuelve la altura absoluta o null */
const DIR8 = [[1, 0], [0, 1], [.7, .7], [.7, -.7], [-1, 0], [0, -1], [-.7, -.7], [-.7, .7]];
function nivelLosa(X, Y, S, ruta){ const casa = (window.C5 && C5.casaEn) || (() => false), f = (x, y) => casa(x, y) ? null : S(x, y); let own = f(X, Y);
  if (own == null) { let s = 0, n = 0; for (const r of [1.5, 3, 5, 8]) { for (const [a, b] of DIR8) { const z = f(X + a * r, Y + b * r); if (z != null) { s += z; n++; } } if (n) break; } own = n ? s / n : S(X, Y); }
  let g = null; if (own != null) { let bul = 0; for (const [a, b] of DIR8) { const m = f(X + a * 1.5, Y + b * 1.5); if (m == null) continue; const q = f(X + a * 3, Y + b * 3); if (q == null) continue; const d = m - (own + q) / 2; if (d > bul && d < 0.8) bul = d; } g = own + 0.14 + Math.min(0.25, bul); }
  const c = ruta(X, -Y); if (!c || c.z == null) return g; const e = c.d - (c.w || 3); if (e > 10) return g; const A = own != null && own < c.z + 0.6 ? Math.max(c.z + 0.1, own + 0.04) : c.z + 0.1; if (g == null) return A;
  /* 24-dic P106 (Carlos, Calle Real: «ese trozo aparece como hundido»; medido en su ordenador: la acera izquierda caía de +0,10 m en el bordillo a −0,36/−1,58 m a 3,5 m, siguiendo un terreno que cae hacia el valle). Cuando el suelo queda por debajo de la calle, la acera se mantiene a nivel de calle los primeros 3 m y baja después. ACERA_A_NIVEL = false: como antes */
  let k = g < A - 0.15 && window.ACERA_A_NIVEL !== false ? Math.max(0, Math.min(1, (e - 3) / Math.max(3, Math.min(7, (A - g) * 4)))) : Math.max(0, Math.min(1, (e - 0.5) / Math.max(2.2, Math.min(4, Math.abs(g - A) * 1.5)))); k = k * k * (3 - 2 * k); return A * (1 - k) + g * k; }
function geoSuelo(P, hR, sub, libre, huecos){ const M0 = obraMadrid();
  /* 27-dic P142 (Carlos: «¿qué raya gris es esa que atraviesa la carretera?»): las aceras unidas venían recortadas contra un trazado anterior de la carretera y no se volvía a mirar. Ahora toda losa de acera se recorta contra la calzada de HOY: cada triángulo se corta por el borde (fc = metros fuera de la calzada) y el corte lleva su canto. ACERA_RECORTE = false: como antes */
  const conCorte = libre && libre.corte && window.ACERA_RECORTE !== false, conSobra = libre && libre.sobra && window.ACERA_RECORTE !== false, M = !conCorte && !conSobra ? M0 : Object.assign(Object.create(Object.getPrototypeOf(M0)), M0);
  /* P142: la banda de la calle antigua que asoma junto a la carretera de hoy, sin acera detrás ni calle que siga, no se dibuja (ni su bordillo) */
  if (conSobra) { const T1 = M0.tri.bind(M0); M.tri = (a, b, c, col, ref) => { if (!libre.sobra((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3)) T1(a, b, c, col, ref); }; }
  if (conCorte) { const mc = new Map(), fc = p => { const k = Math.round(p[0] * 20) + ',' + Math.round(p[2] * 20); let c = mc.get(k); if (c === undefined) { c = libre.corte(p[0], p[2]); mc.set(k, c); } return c && Math.abs(p[1] - c[1]) < 1.6 ? c[0] : 99; };
    const T0 = M0.tri.bind(M0), poli = (Q, col, ref) => { const F = Q.map(fc); let neg = 0; for (const f of F) if (f < 0) neg++; if (!neg) return Q; if (neg === Q.length) return null; const o = [], c = []; for (let i = 0; i < Q.length; i++) { const j = (i + 1) % Q.length, p = Q[i], q = Q[j], fp = F[i], fq = Math.min(F[j], 12), f0 = Math.min(fp, 12); if (f0 >= 0) o.push(p); if ((f0 >= 0) !== (fq >= 0)) { const t = f0 / (f0 - fq), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; o.push(m); c.push(m); } } if (c.length === 2) { const [u, v] = c, d = 0.28, n = o.find(p => p !== u && p !== v) || u, rf = [2 * (u[0] + v[0]) / 2 - n[0] + 0, u[1], 2 * (u[2] + v[2]) / 2 - n[2]], rr = [n[0], u[1], n[2]]; T0([u[0], u[1] - d, u[2]], [v[0], v[1] - d, v[2]], v, col, rr); T0([u[0], u[1] - d, u[2]], v, u, col, rr); } return o.length > 2 ? o : null; };
    M.tri = (a, b, c, col, ref) => { const Q = poli([a, b, c], col, ref); if (Q) for (let k = 1; k + 1 < Q.length; k++) T0(Q[0], Q[k], Q[k + 1], col, ref); };
    const Q0 = M0.quad && M0.quad.bind(M0); if (Q0) M.quad = (a, b, c, d, ...r) => { if (Math.min(fc(a), fc(b), fc(c), fc(d)) >= 0) Q0(a, b, c, d, ...r); }; }
  const off = libre && libre.off ? libre.off : sub === 'pavimento' ? 0.09 : (sub === 'asfalto' || sub === 'glorieta') ? 0.14 : 0.07;   /* 22-dic: las calles, por encima del pavimento de las plazas (la rotonda de abajo de Plaza de España quedaba tapada) */
  const densa = R => { const o = []; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 6)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  const C0 = densa(P), HO = (huecos || []).filter(h => h.length > 2).map(densa), V = C0.concat(...HO);
  let tr; try { tr = THREE.ShapeUtils.triangulateShape(C0.map(([x, z]) => new THREE.Vector2(x, z)), HO.map(h => h.map(([x, z]) => new THREE.Vector2(x, z)))); } catch (e) { return null; }
  const base = sub === 'pavimento' ? [0.80, 0.78, 0.72] : (sub === 'asfalto' || sub === 'glorieta') ? (libre && libre.mad ? [0.555, 0.554, 0.426] : [0.40, 0.40, 0.41]) /* 29-dic P189 (Carlos: «lo que no me gusta es el solado de las calles»): en Madrid, el tono medido del carril de la ruta, para que no parezca una carretera dentro de otra */ : sub === 'grava' ? [0.95, 0.90, 0.82] : sub === 'patio' ? [0.92, 0.91, 0.88] : [0.86, 0.92, 0.80];   /* 22-dic: el césped lleva textura (antes, un verde plano) */
  const hp = new Map(), H = (x, z) => { const k = Math.round(x * 4) + ',' + Math.round(z * 4); if (!hp.has(k)) hp.set(k, hR(x, z) + off); return hp.get(k); };
  /* 22-dic (Carlos, llegando a Plaza de España: «el pavimento queda irregular con zonas verdes, pavimentadas… ¿se podría regularizar?»; la Castellana «salpicada de verde»): antes se partían los triángulos largos del
     polígono hasta 7 m: tiras finísimas, 1,6 millones de triángulos en el centro de Madrid, y aun así asomaba el terreno. Ahora, cuadrícula de 3 m (césped, 4): celda llena = dos triángulos; en el borde se recorta el
     polígono; junto a la calzada la celda se parte en 16 para que el corte no haga dientes. En las líneas de la cuadrícula la altura se interpola igual por los dos lados: sin grietas */
  /* 22-dic (Carlos: «la calle en rojo está bien la idea, pero no está bien finalizada»): el suelo del pueblo tiene un punto por metro y asomaba entre los de la cuadrícula; cada nudo toma el más alto de su alrededor */
  const nud = new Map(), Hn = (p, q) => { const k = p + ',' + q; let v = nud.get(k); if (v != null) return v; const x = p * cg, z = q * cg; if (libre && libre.nodo && window.LOSA_AL_BORDE !== false) { v = libre.nodo(x, z); if (v != null) { nud.set(k, v); return v; } } v = H(x, z); if (sub !== 'cesped' || (libre && libre.fino)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]]) { const w = H(x + a, z + b); if (w > v && w < v + 1.2) v = w; } if (libre && libre.via) { const t = libre.via(x, z, v, H(x, z) - off); if (t != null) v = t; } nud.set(k, v); return v; };
  const cg = sub === 'cesped' && !(libre && libre.fino) ? 4 : 3, HL = (x, z) => { const u = x / cg, v = z / cg, i = Math.floor(u + 1e-6), j = Math.floor(v + 1e-6), a = Math.max(0, u - i), b = Math.max(0, v - j), h = (p, q) => Hn(p, q);
    if (a < 1e-4 && b < 1e-4) return h(i, j); if (a < 1e-4) return h(i, j) * (1 - b) + h(i, j + 1) * b; if (b < 1e-4) return h(i, j) * (1 - a) + h(i + 1, j) * a; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  /* 24-dic P101 (Carlos, Segovia, junto a San Martín y en la bajada al Alcázar: «el pavimentado de baldosas con esa pendiente no queda bien»; «aterrazar la superficie poniendo escalera, que dé
     impresión de zona urbanizada»). La acera de baldosa se tendía como una rampa sobre la cuesta. Ahora la celda de 3 m en cuesta se dibuja como ESCALINATA: peldaños a nivel (cotas absolutas, así
     casan de una celda a otra y de una losa a otra), con su contrahuella. El peldaño toma la cota de ARRIBA de su franja: nunca queda por debajo de la rampa que había. Donde la celda de al lado
     no va en peldaños, o se acaba la losa, un faldón cierra el canto. Se trabaja por polígonos (la celda entera, o el recorte del borde), no por triángulos: la primera versión, por triángulos,
     metía 1,4 millones de triángulos en Segovia. window.ESCALINATA = false: como antes. Contadores en window.ESCALINATAS = { celdas, tri } */
  const EH = window.ESCALINATA_H || 0.3, EU = window.ESCALINATA_U || 0.15, ESC = sub === 'pavimento' && !!libre && libre.base0 != null && window.ESCALINATA !== false, EB = ESC ? libre.base0 : 0, escC = new Map(), ECN = (window.ESCALINATAS = window.ESCALINATAS || { celdas: 0, tri: 0 });
  const escal = (i, j) => { const k = i + ',' + j; let v = escC.get(k); if (v === undefined) { const h0 = Hn(i, j), h1 = Hn(i + 1, j), h2 = Hn(i, j + 1), h3 = Hn(i + 1, j + 1), gx = (h1 + h3 - h0 - h2) / 2 / cg, gz = (h2 + h3 - h0 - h1) / 2 / cg, g2 = gx * gx + gz * gz; v = g2 > EU * EU && g2 < 2.25; /* 27-dic P145 (Carlos, Eresma y Fuencisla: «las terrazas en el pavimento y los bancales esos y las escaleras»): las losas en cuesta sólo se hacen escalera dentro de un barrio de casas; junto a una carretera abierta, rampa. window.ESCALINATA_CASCO = false: como antes */ if (v && libre.casco && !libre.casco((i + 0.5) * cg, (j + 0.5) * cg)) v = false;
    if (v) { const a0 = Hn(i - 1, j - 1), a1 = Hn(i + 2, j - 1), a2 = Hn(i - 1, j + 2), a3 = Hn(i + 2, j + 2), wx = (a1 + a3 - a0 - a2) / 6 / cg, wz = (a2 + a3 - a0 - a1) / 6 / cg; if (wx * wx + wz * wz < EU * EU * 0.36) v = false; }   /* una cuesta de verdad sigue a 9 m: un bache suelto en una plaza llana no se hace peldaños */ escC.set(k, v); } return v; };
  /* junto a la calzada (3 m) el peldaño baja hasta fundirse con la acera en el bordillo: si no, quedaba un murete de hasta 40 cm al borde de la calle (Carlos: «hay como un muro que sale mucho») */
  const eN = new Map(), eNodo = (p, q) => { const k = p + ',' + q; let v = eN.get(k); if (v === undefined) { v = 99; if (libre.eje) { const c = libre.eje(p * cg, q * cg); if (c && c.d != null) v = c.d - (c.w || 3); } eN.set(k, v); } return v; };
  const cortaE = (pl, T, alto) => { const o = []; for (let k = 0; k < pl.length; k++) { const a = pl[k], b = pl[(k + 1) % pl.length], ia = alto ? a[2] >= T : a[2] <= T, ib = alto ? b[2] >= T : b[2] <= T; if (ia) o.push(a); if (ia !== ib) { const t = (T - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, T, a[3] & b[3]]); } } return o; };
  const enLinea = (p, q, e) => { const u = p[e] / cg, r = Math.round(u); return Math.abs(u - r) < 1e-4 && Math.abs(q[e] / cg - r) < 1e-4 ? r : null; };
  const tono = (cx, cz) => { const j = (Math.abs(Math.sin(Math.floor(cx / cg) * 12.9898 + Math.floor(cz / cg) * 78.233) * 43758.5453) % 1 - 0.5) * 0.03; return new THREE.Color(base[0] * (1 + j), base[1] * (1 + j), base[2] * (1 + j)); };
  /* Q: polígono convexo [x, z, altura, marca]; de(p, q): ¿ese lado da a fuera? (los lados que caen en la cuadrícula se miran aquí: llevan faldón si la celda de al lado no va en peldaños) */
  const peldP = (Q, ci, cj, de) => { let mn = 1e9, mx = -1e9, sx = 0, sz = 0; for (const p of Q) { mn = Math.min(mn, p[2]); mx = Math.max(mx, p[2]); sx += p[0]; sz += p[1]; } const cx = sx / Q.length, cz = sz / Q.length; if (!libre(cx, cz)) return; const col = tono(cx, cz), ref = [cx, -1e4, cz];
    const fuera = (p, q) => { let r = enLinea(p, q, 0); if (r != null) return !escal(r === ci ? ci - 1 : ci + 1, cj); r = enLinea(p, q, 1); if (r != null) return !escal(ci, r === cj ? cj - 1 : cj + 1); return de ? de(p, q) : false; };
    const lo = Math.ceil((mn + EB) / EH - 1e-6), hi = Math.ceil((mx + EB) / EH - 1e-6); ECN.celdas++;
    const e0 = eNodo(ci, cj), e1 = eNodo(ci + 1, cj), e2 = eNodo(ci, cj + 1), e3 = eNodo(ci + 1, cj + 1), cerca = Math.min(e0, e1, e2, e3) < 3.2, kf = p => { if (!cerca) return 1; const a = Math.max(0, Math.min(1, p[0] / cg - ci)), b = Math.max(0, Math.min(1, p[1] / cg - cj)); let t = (((e0 * (1 - a) + e1 * a) * (1 - b) + (e2 * (1 - a) + e3 * a) * b) - 0.2) / 3; t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, Yp = (p, y) => { const k = kf(p); return k >= 1 ? y : p[2] + (y - p[2]) * k; };
    /* los recortes pequeños del borde (menos de 0,3 m2: medido, 4 de cada 10 polígonos y la cuarta parte de los triángulos) van enteros al peldaño de su centro, sin contrahuellas */
    if (de && lo < hi) { let ar = 0; for (let k = 1; k + 1 < Q.length; k++) ar += Math.abs((Q[k][0] - Q[0][0]) * (Q[k + 1][1] - Q[0][1]) - (Q[k + 1][0] - Q[0][0]) * (Q[k][1] - Q[0][1])); if (ar < 0.6) { const y = Math.ceil((HL(cx, cz) + EB) / EH - 1e-6) * EH - EB; for (let k = 1; k + 1 < Q.length; k++) { M.tri([Q[0][0], Yp(Q[0], y), Q[0][1]], [Q[k][0], Yp(Q[k], y), Q[k][1]], [Q[k + 1][0], Yp(Q[k + 1], y), Q[k + 1][1]], col, ref); ECN.tri++; } return; } }
    for (let n = lo; n <= hi; n++) { const y = n * EH - EB; let pl = Q; if (n > lo) pl = cortaE(pl, y - EH, true); if (n < hi) pl = cortaE(pl, y, false); if (pl.length < 3) continue;
      for (let k = 1; k + 1 < pl.length; k++) { M.tri([pl[0][0], Yp(pl[0], y), pl[0][1]], [pl[k][0], Yp(pl[k], y), pl[k][1]], [pl[k + 1][0], Yp(pl[k + 1], y), pl[k + 1][1]], col, ref); ECN.tri++; }
      for (let k = 0; k < pl.length; k++) { const p = pl[k], q = pl[(k + 1) % pl.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02) continue;
        if (Math.abs(p[2] - y) < 1e-7 && Math.abs(q[2] - y) < 1e-7) { if (n < hi) { const kp = kf(p), kq = kf(q); if (kp + kq > 0.05) { M.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + EH * kq, q[1]], [p[0], y + EH * kp, p[1]], col); ECN.tri += 2; } } continue; }   /* contrahuella */
        if (n > lo && Math.abs(p[2] - y + EH) < 1e-7 && Math.abs(q[2] - y + EH) < 1e-7) continue;   /* el corte de abajo: su contrahuella la pone el peldaño de abajo */
        { const yp = Yp(p, y), yq = Yp(q, y); if (Math.max(yp - p[2], yq - q[2]) > 0.03 && fuera(p, q)) { M.quad([p[0], yp, p[1]], [q[0], yq, q[1]], [q[0], q[2], q[1]], [p[0], p[2], p[1]], col); ECN.tri += 2; } } } } };   /* faldón */
  const pinta = (a, b, c) => { const cx = (a[0] + b[0] + c[0]) / 3, cz = (a[1] + b[1] + c[1]) / 3; if (libre && !libre(cx, cz)) return; const j = (Math.abs(Math.sin(Math.floor(cx / cg) * 12.9898 + Math.floor(cz / cg) * 78.233) * 43758.5453) % 1 - 0.5) * (sub === 'cesped' ? 0.06 : 0.03), col = new THREE.Color(base[0] * (1 + j), base[1] * (1 + j), base[2] * (1 + j));
    M.tri([a[0], HL(a[0], a[1]), a[1]], [b[0], HL(b[0], b[1]), b[1]], [c[0], HL(c[0], c[1]), c[1]], col, [cx, -1e4, cz]); };
  const RT = [C0, ...HO], BOR = new Map(), ck = (i, j) => i + ',' + j; let i0 = 1e9, j0 = 1e9, i1 = -1e9, j1 = -1e9;
  for (const R of RT) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; for (const [e, f] of [[0, 0], [.42, 0], [-.42, 0], [0, .42], [0, -.42]]) { const p = Math.floor((x + e) / cg), q = Math.floor((z + f) / cg); if (!BOR.has(ck(p, q))) BOR.set(ck(p, q), 1); i0 = Math.min(i0, p); i1 = Math.max(i1, p); j0 = Math.min(j0, q); j1 = Math.max(j1, q); } } }
  const llana = (i, j) => { if (sub !== 'asfalto') return true; const h = [HL(i * cg, j * cg), HL((i + 1) * cg, j * cg), HL(i * cg, (j + 1) * cg), HL((i + 1) * cg, (j + 1) * cg)], gx = (h[1] + h[3] - h[0] - h[2]) / 2 / cg, gz = (h[2] + h[3] - h[0] - h[1]) / 2 / cg; return gx * gx + gz * gz < 0.3; };   /* v277: el asfalto no se estira por los taludes (más de un 55 %) */
  const celda = (i, j) => { if (!llana(i, j)) return; const x = i * cg, z = j * cg; let m = 1; if (libre) { let s = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) s += libre(x + a * cg, z + b * cg) ? 1 : 0; if (!s) return; if (s < 5) m = 4; } const d = cg / m;
    if (ESC && escal(i, j)) { for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) { const Q = [[x + a * d, z + b * d], [x + a * d + d, z + b * d], [x + a * d + d, z + b * d + d], [x + a * d, z + b * d + d]].map(p => [p[0], p[1], HL(p[0], p[1]), 0]); peldP(Q, i, j, m > 1 ? () => true : null); } return; }
    for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) { const p = [x + a * d, z + b * d], q = [x + a * d + d, z + b * d], r = [x + a * d + d, z + b * d + d], s = [x + a * d, z + b * d + d]; pinta(p, q, r); pinta(p, r, s); } };
  /* celdas llenas: por filas, contando cruces */
  for (let j = j0; j <= j1; j++) { const zc = (j + .5) * cg, X = []; for (const R of RT) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; if ((a[1] > zc) !== (b[1] > zc)) X.push(a[0] + (b[0] - a[0]) * (zc - a[1]) / (b[1] - a[1])); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.ceil(X[k] / cg - .5); (i + .5) * cg < X[k + 1]; i++) if (!BOR.has(ck(i, j))) celda(i, j); }
  /* celdas del borde: los triángulos del polígono recortados a la celda */
  const corta = (P, e, s, l) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = (a[e] - l) * s, db = (b[e] - l) * s; if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; q[e] = l; q[2] = a[2] & b[2]; o.push(q); } } return o; };
  const sigV = []; { let o = 0; for (const R of RT) { for (let i = 0; i < R.length; i++) sigV[o + i] = o + (i + 1) % R.length; o += R.length; } }
  for (const [ta, tb, tc] of tr) { const T3 = [[V[ta][0], V[ta][1], 5], [V[tb][0], V[tb][1], 3], [V[tc][0], V[tc][1], 6]], om = ESC ? ((sigV[ta] === tb || sigV[tb] === ta ? 1 : 0) | (sigV[tb] === tc || sigV[tc] === tb ? 2 : 0) | (sigV[tc] === ta || sigV[ta] === tc ? 4 : 0)) : 0, a0 = Math.floor(Math.min(T3[0][0], T3[1][0], T3[2][0]) / cg), a1 = Math.floor(Math.max(T3[0][0], T3[1][0], T3[2][0]) / cg), b0 = Math.floor(Math.min(T3[0][1], T3[1][1], T3[2][1]) / cg), b1 = Math.floor(Math.max(T3[0][1], T3[1][1], T3[2][1]) / cg);
    for (let i = a0; i <= a1; i++) { const tira = corta(corta(T3, 0, 1, i * cg), 0, -1, (i + 1) * cg); if (tira.length < 3) continue; let z0 = 1e9, z1 = -1e9; for (const q of tira) { z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } for (let j = Math.floor(z0 / cg); j <= Math.floor(z1 / cg); j++) { if (!BOR.has(ck(i, j)) || !llana(i, j)) continue; const Q = corta(corta(tira, 1, 1, j * cg), 1, -1, (j + 1) * cg); if (ESC && escal(i, j)) { let ar = 0; for (let k = 1; k + 1 < Q.length; k++) ar += Math.abs((Q[k][0] - Q[0][0]) * (Q[k + 1][1] - Q[0][1]) - (Q[k + 1][0] - Q[0][0]) * (Q[k][1] - Q[0][1])); if (Q.length > 2 && ar > 0.004) peldP(Q.map(p => [p[0], p[1], HL(p[0], p[1]), p[2] | 0]), i, j, (p, q) => (p[3] & q[3] & om) !== 0); continue; } for (let k = 1; k + 1 < Q.length; k++) if (Math.abs((Q[k][0] - Q[0][0]) * (Q[k + 1][1] - Q[0][1]) - (Q[k + 1][0] - Q[0][0]) * (Q[k][1] - Q[0][1])) > 0.004) pinta(Q[0], Q[k], Q[k + 1]); } } }
  /* bordillo de granito en el borde de las calles (22-dic): sólo donde al otro lado no hay más calle ni pasa la calzada de la ruta */
  if (sub === 'asfalto' && libre && libre.calle) { const cb = new THREE.Color(1.9, 1.86, 1.76), cs = new THREE.Color(1.3, 1.28, 1.22), cv = new THREE.Color(1.25, 1.22, 1.15); for (const R of RT) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 1.5)); let sx = -uz, sz = ux; { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let d = false; const px = mx + sx * 0.05, pz = mz + sz * 0.05; for (const Q of RT) for (let k = 0, j = Q.length - 1; k < Q.length; j = k++) { const e = Q[k], f = Q[j]; if ((e[1] > pz) !== (f[1] > pz) && px < (f[0] - e[0]) * (pz - e[1]) / (f[1] - e[1]) + e[0]) d = !d; } if (d) { sx = -sx; sz = -sz; } }
      for (let k = 0; k < n; k++) { const p = [a[0] + ux * L * k / n, a[1] + uz * L * k / n], q = [a[0] + ux * L * (k + 1) / n, a[1] + uz * L * (k + 1) / n], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if ((libre.ladera && libre.ladera(mx, mz)) || !libre.borde(mx, mz) || !libre.borde(mx + sx * 0.8, mz + sz * 0.8) || libre.calle(mx + sx * 0.7, mz + sz * 0.7) || !llana(Math.floor(mx / cg), Math.floor(mz / cg))) continue;
        const h = 0.1, w = 0.32, y0 = HL(p[0], p[1]) + h, y1 = HL(q[0], q[1]) + h, P1 = [p[0] + sx * w, p[1] + sz * w], Q1 = [q[0] + sx * w, q[1] + sz * w], ct = [mx, -1e4, mz]; M.tri([p[0], y0, p[1]], [q[0], y1, q[1]], [Q1[0], y1, Q1[1]], cb, ct); M.tri([p[0], y0, p[1]], [Q1[0], y1, Q1[1]], [P1[0], y0, P1[1]], cb, ct);
        const cd = [mx + sx * 5, y0, mz + sz * 5], ce = [mx - sx * 5, y0, mz - sz * 5]; M.tri([p[0], y0 - h, p[1]], [q[0], y1 - h, q[1]], [q[0], y1, q[1]], cs, cd); M.tri([p[0], y0 - h, p[1]], [q[0], y1, q[1]], [p[0], y0, p[1]], cs, cd); 
        /* acera de 3,8 m detrás del bordillo, hasta donde no haya otra calle */
        if (!window.CALLES_UNIDAS) { const an = 1.9; let pa = P1, qa = Q1, ya = y0, yb = y1; for (let s = 1; s <= 2; s++) { const w2 = w + an * s, pb = [p[0] + sx * w2, p[1] + sz * w2], qb = [q[0] + sx * w2, q[1] + sz * w2], xm = (pb[0] + qb[0]) / 2, zm = (pb[1] + qb[1]) / 2; if (libre.calle(xm, zm) || !libre(xm, zm)) { if (s === 1) { M.tri([P1[0], y0 - 0.5, P1[1]], [Q1[0], y1 - 0.5, Q1[1]], [Q1[0], y1, Q1[1]], cs, ce); M.tri([P1[0], y0 - 0.5, P1[1]], [Q1[0], y1, Q1[1]], [P1[0], y0, P1[1]], cs, ce); } break; }
            const yc = Math.min(ya + 0.5, Math.max(ya - 0.5, HL(pb[0], pb[1]) + h)), yd = Math.min(yb + 0.5, Math.max(yb - 0.5, HL(qb[0], qb[1]) + h)); M.tri([pa[0], ya, pa[1]], [qa[0], yb, qa[1]], [qb[0], yd, qb[1]], cv, ct); M.tri([pa[0], ya, pa[1]], [qb[0], yd, qb[1]], [pb[0], yc, pb[1]], cv, ct);
            if (s === 2) { M.tri([pb[0], yc - 0.7, pb[1]], [qb[0], yd - 0.7, qb[1]], [qb[0], yd, qb[1]], cs, ce); M.tri([pb[0], yc - 0.7, pb[1]], [qb[0], yd, qb[1]], [pb[0], yc, pb[1]], cs, ce); } pa = pb; qa = qb; ya = yc; yb = yd; } } } } }
  /* 24-dic: bordillo de granito de la losa contra la calzada de la ruta: canto a la vista y piedra de 20 cm */
  if (sub === 'pavimento' && libre && libre.eje && window.LOSA_AL_BORDE !== false) { const cb = new THREE.Color(1.22, 1.2, 1.14), cc = new THREE.Color(1.75, 1.72, 1.64); const dentro = (px, pz) => { let d = false; for (const Q of RT) for (let k = 0, j = Q.length - 1; k < Q.length; j = k++) { const e = Q[k], f = Q[j]; if ((e[1] > pz) !== (f[1] > pz) && px < (f[0] - e[0]) * (pz - e[1]) / (f[1] - e[1]) + e[0]) d = !d; } return d; };
    for (const R of RT) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.12) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, r = libre.eje(mx, mz); if (!r || r.d > (r.w || 3) + 0.9 || !libre(mx, mz)) continue;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let sx = -uz, sz = ux; if (!dentro(mx + sx * 0.06, mz + sz * 0.06)) { sx = -sx; sz = -sz; } const n = Math.max(1, Math.round(L / 1.2)), w = 0.2, ct = [mx, -1e4, mz];
      for (let k = 0; k < n; k++) { const p = [a[0] + ux * L * k / n, a[1] + uz * L * k / n], q = [a[0] + ux * L * (k + 1) / n, a[1] + uz * L * (k + 1) / n], y0 = HL(p[0], p[1]) + 0.018, y1 = HL(q[0], q[1]) + 0.018, P1 = [p[0] + sx * w, p[1] + sz * w], Q1 = [q[0] + sx * w, q[1] + sz * w], cd = [mx + sx * 5, y0, mz + sz * 5];
        M.tri([p[0], y0, p[1]], [q[0], y1, q[1]], [Q1[0], HL(Q1[0], Q1[1]) + 0.018, Q1[1]], cb, ct); M.tri([p[0], y0, p[1]], [Q1[0], HL(Q1[0], Q1[1]) + 0.018, Q1[1]], [P1[0], HL(P1[0], P1[1]) + 0.018, P1[1]], cb, ct);
        M.tri([p[0], y0 - 0.45, p[1]], [q[0], y1 - 0.45, q[1]], [q[0], y1, q[1]], cc, cd); M.tri([p[0], y0 - 0.45, p[1]], [q[0], y1, q[1]], [p[0], y0, p[1]], cc, cd); } } }
  return M.out.P.length ? geoFin(M.out) : null; }
function geoSingular(tipo, P, hR, foco){ const M = obraMadrid(); let hMin = Infinity; for (const [x, z] of P) hMin = Math.min(hMin, hR(x, z)); const yb = hMin, vid = tono(0x2c3238), pizarra = tono(0x3b4148), oro = MAD.dorado(), br = MAD.bronce();
  if (tipo === 'metropolis') {   /* 1911: piedra blanca, rotonda en la esquina de Alcalá con Gran Vía y la cúpula de pizarra con la Victoria alada */
    const H = yb + 27, blanco = tono(0xf1ece2); fachadas(M, P, yb, H, blanco, vid, 0, { piso: 4.0, paso: 3.0, bajo: 5.0, colBajo: tono(0x3d4a52), marco: tono(0xd8cfbc) });
    const esq = verticeHacia(P, foco[0], foco[1]), [tx, tz] = haciaDentro(esq, P, 7.5);
    M.cil(tx, tz, 7.6, 7.6, yb - 1, H + 0.9, blanco, 20); for (let k = 0; k < 20; k++) { const t = k / 20 * Math.PI * 2; M.cil(tx + Math.cos(t) * 7.75, tz + Math.sin(t) * 7.75, 0.32, 0.3, yb + 13, H, tono(0xe6dfcf), 8); }
    M.cil(tx, tz, 6.6, 6.6, H + 0.9, H + 5.0, blanco, 20); for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2; M.cil(tx + Math.cos(t) * 6.7, tz + Math.sin(t) * 6.7, 0.35, 0.32, H + 0.9, H + 5.0, tono(0xe6dfcf), 8); }
    M.cil(tx, tz, 7.0, 7.0, H + 5.0, H + 5.6, tono(0xe0d8c6), 20, true); M.cupula(tx, tz, 6.4, H + 5.6, 7.2, pizarra, 20);
    for (let k = 0; k < 10; k++) { const t = k / 10 * Math.PI * 2; for (let j = 0; j < 5; j++) { const a0 = j / 5 * Math.PI / 2, a1 = (j + 1) / 5 * Math.PI / 2, p0 = [tx + Math.cos(t) * Math.cos(a0) * 6.45, H + 5.6 + Math.sin(a0) * 7.25, tz + Math.sin(t) * Math.cos(a0) * 6.45], p1 = [tx + Math.cos(t) * Math.cos(a1) * 6.45, H + 5.6 + Math.sin(a1) * 7.25, tz + Math.sin(t) * Math.cos(a1) * 6.45];
      M.caja((p0[0] + p1[0]) / 2, (p0[2] + p1[2]) / 2, t, Math.max(0.12, Math.hypot(p0[0] - p1[0], p0[2] - p1[2]) / 2), 0.14, Math.min(p0[1], p1[1]), Math.max(p0[1], p1[1]) + 0.1, oro); } }
    M.cil(tx, tz, 7.05, 7.05, H + 5.6, H + 6.0, oro, 20); M.cil(tx, tz, 1.3, 1.1, H + 12.6, H + 14.2, oro, 10, true);
    const yV = H + 14.2; M.cil(tx, tz, 0.35, 0.3, yV, yV + 2.3, br, 8, true); M.cil(tx, tz, 0.26, 0.24, yV + 2.3, yV + 2.75, br, 8, true);   /* la Victoria alada */
    for (const s of [-1, 1]) { M.tri([tx, yV + 1.9, tz], [tx + s * 2.2, yV + 3.8, tz + 0.4], [tx + s * 1.4, yV + 1.2, tz - 0.3], br, [tx, yV + 2, tz + 3]); M.tri([tx, yV + 1.9, tz], [tx + s * 1.4, yV + 1.2, tz - 0.3], [tx + s * 2.2, yV + 3.8, tz + 0.4], br, [tx, yV + 2, tz - 3]); } }
  else if (tipo === 'cibelesPal') {   /* Palacio de Comunicaciones (1919): piedra blanca, torre central sobre Cibeles, torreones y pináculos */
    const H = yb + 31, blanco = tono(0xf3f0e8); fachadas(M, P, yb, H, blanco, vid, 0, { piso: 4.0, paso: 3.4, bajo: 6.0, colBajo: tono(0x4a5258), marco: tono(0xdcd5c4), tejado: tono(0x55616d) });
    const E = ejeP(P); let best = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.hypot(mx - foco[0], mz - foco[1]); if (L > 20 && (!best || d < best.d)) best = { d, mx, mz, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
    const [tx, tz] = haciaDentro([best.mx, best.mz], P, 11), an = best.a;
    M.caja(tx, tz, an, 9, 9, H, H + 18, blanco); fachadas(M, [[tx - 9, tz - 9], [tx + 9, tz - 9], [tx + 9, tz + 9], [tx - 9, tz + 9]].map(([x, z]) => [tx + (x - tx) * Math.cos(an) - (z - tz) * Math.sin(an), tz + (x - tx) * Math.sin(an) + (z - tz) * Math.cos(an)]), H, H + 18, blanco, vid, 0, { piso: 4.5, paso: 3.0 });
    M.caja(tx, tz, an, 7.2, 7.2, H + 18.9, H + 24, blanco); M.cil(tx, tz, 7.0, 0.6, H + 24, H + 33, pizarra, 4, true);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const px = tx + (s * 8.2) * Math.cos(an) - (t * 8.2) * Math.sin(an), pz = tz + (s * 8.2) * Math.sin(an) + (t * 8.2) * Math.cos(an); M.cil(px, pz, 1.0, 1.0, H + 18, H + 24, blanco, 8); M.cil(px, pz, 1.1, 0.1, H + 24, H + 29, pizarra, 8, true); }
    for (let k = 0; k < P.length; k += Math.max(1, Math.floor(P.length / 12))) { const [px, pz] = haciaDentro(P[k], P, 1.2); M.cil(px, pz, 0.45, 0.06, H + 0.9, H + 5.5, blanco, 6, true); }
    const C4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [E.cx + s * E.L * 0.92 * Math.cos(an) - t * E.W * 0.92 * Math.sin(an), E.cz + s * E.L * 0.92 * Math.sin(an) + t * E.W * 0.92 * Math.cos(an)]);
    for (const [px, pz] of C4) if (dentroP(px, pz, P)) { M.caja(px, pz, an, 3.5, 3.5, H, H + 7, blanco); M.cil(px, pz, 3.4, 0.3, H + 7, H + 12, pizarra, 4, true); } }
  else if (tipo === 'correos') {   /* Real Casa de Correos (Sol, 1768): ladrillo y granito, y la torre del reloj de las campanadas */
    const H = yb + 17, ladr = tono(0xa95c45); fachadas(M, P, yb, H, ladr, tono(0x3a3f42), 0, { piso: 5.2, paso: 3.6, bajo: 5.6, zocalo: 1.4, marco: tono(0xe3dccb), cornisa: tono(0xe3dccb), tejado: tono(0x7c5e4c) });
    const fr = verticeHacia(P, foco[0], foco[1]); let best = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.hypot(mx - foco[0], mz - foco[1]); if (L > 15 && (!best || d < best.d)) best = { d, mx, mz, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
    const [tx, tz] = haciaDentro([best.mx, best.mz], P, 3.2), an = best.a, gr = tono(0xe3dccb);
    M.caja(tx, tz, an, 4.2, 3.0, H - 3, H + 4.5, gr); M.caja(tx, tz, an, 3.4, 2.4, H + 4.5, H + 8.5, gr);
    for (const s of [-1, 1]) { const px = tx - Math.sin(an) * s * 2.45 * 0 + Math.cos(an + Math.PI / 2) * s * 2.45, pz = tz + Math.sin(an + Math.PI / 2) * s * 2.45; M.cil(px, pz, 1.25, 1.25, H + 5.4, H + 7.8, tono(0xf6f3ea), 16, true); M.cil(px, pz, 1.32, 1.32, H + 5.3, H + 5.45, tono(0x2b2b2b), 16, true); }
    M.caja(tx, tz, an, 3.7, 2.7, H + 8.5, H + 9.0, gr); for (const s of [-1, 1]) for (const t of [-1, 1]) M.caja(tx + Math.cos(an) * s * 2.6 - Math.sin(an) * t * 1.6, tz + Math.sin(an) * s * 2.6 + Math.cos(an) * t * 1.6, an, 0.12, 0.12, H + 9.0, H + 12.2, tono(0x2f3436));
    M.cil(tx, tz, 2.2, 1.0, H + 12.2, H + 13.2, tono(0x2f3436), 8, true); M.cil(tx, tz, 1.0, 0.05, H + 13.2, H + 16.5, tono(0x2f3436), 8, true); M.cil(tx, tz, 0.55, 0.55, H + 11.6, H + 12.2, oro, 10, true); }
  else if (tipo === 'bancoEsp') {   /* Banco de España (1891): piedra, mansarda de pizarra y la rotonda de la esquina de Alcalá con el Prado */
    const H = yb + 22, piedra = tono(0xe6dfcd); fachadas(M, P, yb, H, piedra, vid, 0, { piso: 4.2, paso: 3.6, bajo: 5.0, zocalo: 2.4, marco: tono(0xd4ccb8), tejado: pizarra });
    const E = ejeP(P); { const Pm = P.map(p => haciaDentro(p, P, 3)); M.lamina(Pm, H + 4.5, pizarra); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = Pm[(i + 1) % P.length], d = Pm[i]; M.quad([a[0], H + 0.9, a[1]], [b[0], H + 0.9, b[1]], [c[0], H + 4.5, c[1]], [d[0], H + 4.5, d[1]], pizarra, [E.cx, H - 5, E.cz]); } }
    const esq = verticeHacia(P, foco[0], foco[1]), [tx, tz] = haciaDentro(esq, P, 9);
    M.cil(tx, tz, 9.5, 9.5, yb - 1, H + 1, piedra, 20); for (let k = 0; k < 14; k++) { const t = k / 14 * Math.PI * 2; M.cil(tx + Math.cos(t) * 9.7, tz + Math.sin(t) * 9.7, 0.45, 0.42, yb + 7, H - 1, tono(0xd8d0bc), 8); }
    M.cil(tx, tz, 8.0, 8.0, H + 1, H + 5.5, piedra, 20); M.cupula(tx, tz, 8.4, H + 5.5, 6.0, pizarra, 20); M.cil(tx, tz, 1.2, 0.9, H + 11.5, H + 13.5, piedra, 8, true); M.cil(tx, tz, 0.6, 0.05, H + 13.5, H + 15.5, oro, 8, true); }
  else if (tipo === 'palacioReal') {   /* Palacio Real (Sacchetti, 1764): piedra de Colmenar sobre zócalo almohadillado de granito, pilastras, balaustrada con estatuas; en la ladera del Campo del Moro el zócalo baja hasta el suelo */
    const [cx, cz] = centroP(P), yc = hR(cx, cz), H = yc + 30, blanco = tono(0xefe9dc), gr = tono(0xb4aea2);
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; M.quad([a[0], hR(a[0], a[1]) - 2, a[1]], [b[0], hR(b[0], b[1]) - 2, b[1]], [b[0], yc + 0.2, b[1]], [a[0], yc + 0.2, a[1]], gr, [cx, yc - 5, cz]); }
    fachadas(M, P, yc, H, blanco, tono(0x3b4248), 0, { piso: 5.2, paso: 4.2, bajo: 7.0, zocalo: 7.0, colZ: gr, marco: tono(0xddd5c3), cornisa: tono(0xe6dfcf), tejado: tono(0x7d7a74) });
    const Pm = P.map(p => haciaDentro(p, P, 0.4)); M.pretil(Pm, H + 0.9, H + 2.2, 0.5, tono(0xe9e3d6));
    for (let i = 0; i < P.length; i += 2) { const [sx, sz] = haciaDentro(P[i], P, 0.4); M.cil(sx, sz, 0.45, 0.4, H + 2.2, H + 3.0, tono(0xe9e3d6), 6, true); M.cil(sx, sz, 0.3, 0.25, H + 3.0, H + 5.0, tono(0xd9d2c2), 6, true); M.cil(sx, sz, 0.2, 0.18, H + 5.0, H + 5.5, tono(0xd9d2c2), 6, true); } }
  else if (tipo === 'almudena' || tipo === 'prado' || tipo === 'principePio') {   /* v276 (Carlos: «no se ve la catedral de la Almudena»; «el Museo del Prado sí lo deberíamos poner»; «falta la estación de Príncipe Pío») */
    const lado = (minL) => { let best = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.hypot(mx - foco[0], mz - foco[1]); if (L > minL && (!best || d < best.d)) best = { d, a, b, mx, mz, L }; }
      if (!best) return null; const ux = (best.b[0] - best.a[0]) / best.L, uz = (best.b[1] - best.a[1]) / best.L; let nx = uz, nz = -ux; if (dentroP(best.mx + nx * 0.6, best.mz + nz * 0.6, P)) { nx = -nx; nz = -nz; } return Object.assign(best, { ux, uz, nx, nz, an: Math.atan2(uz, ux) }); };
    if (tipo === 'almudena') {   /* catedral (1993): piedra blanca, cúpula de pizarra gris sobre tambor con columnas, y las dos torres de la fachada que mira al Palacio Real */
      const H = yb + 21, bl = tono(0xf1ede5), gris = tono(0x66717a), crema = tono(0xe2dbcd);
      fachadas(M, P, yb, H, bl, vid, 0, { piso: 6.5, paso: 4.6, bajo: 8, zocalo: 1.4, colZ: tono(0xb9b3a7), marco: crema, cornisa: crema, tejado: tono(0x7d848c) });
      const [cx, cz] = centroP(P); M.cil(cx, cz, 8.2, 8.2, H, H + 9, bl, 24); for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2; M.cil(cx + Math.cos(t) * 8.4, cz + Math.sin(t) * 8.4, 0.38, 0.34, H + 0.5, H + 8.5, crema, 8); }
      M.cil(cx, cz, 8.8, 8.8, H + 9, H + 9.8, crema, 24, true); M.cupula(cx, cz, 8.4, H + 9.8, 11, gris, 24); M.cil(cx, cz, 1.8, 1.8, H + 20.4, H + 23.6, bl, 10); M.cil(cx, cz, 2.1, 0.15, H + 23.6, H + 26.8, gris, 10, true);
      M.caja(cx, cz, 0, 0.12, 0.12, H + 26.6, H + 29.2, oro); M.caja(cx, cz, 0, 0.75, 0.12, H + 28.1, H + 28.4, oro);
      const F = lado(20); if (F) for (const q of [F.a, F.b]) { const [tx, tz] = haciaDentro(q, P, 7);
        M.caja(tx, tz, F.an, 3.6, 3.6, yb - 1, H + 12, bl); fachadas(M, [[-3.6, -3.6], [3.6, -3.6], [3.6, 3.6], [-3.6, 3.6]].map(([u, v]) => [tx + u * F.ux - v * F.uz, tz + u * F.uz + v * F.ux]), H, H + 12, bl, vid, 0, { piso: 6, paso: 2.4 });
        M.caja(tx, tz, F.an, 2.8, 2.8, H + 12.9, H + 17, bl); M.cupula(tx, tz, 3.1, H + 17, 4.2, gris, 12); M.cil(tx, tz, 0.5, 0.05, H + 21, H + 23.5, gris, 6, true); } }
    else if (tipo === 'prado') {   /* Edificio Villanueva (1785): ladrillo rojo con piedra de Colmenar en zócalo, pilastras y cornisa; la puerta de Velázquez con sus columnas dóricas hacia el paseo */
      const H = yb + 15, ladr = tono(0xb2654b), pie = tono(0xe4ddcc);
      fachadas(M, P, yb, H, ladr, tono(0x3c3a36), 0, { piso: 6.5, paso: 4.4, bajo: 7, zocalo: 3, colZ: pie, marco: pie, cornisa: pie, tejado: tono(0x8b8f90) });
      const F = lado(40); if (F) { const n = 6, sep = 3.4, cx0 = F.mx + F.nx * 4.5, cz0 = F.mz + F.nz * 4.5;
        for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * sep; M.cil(cx0 + F.ux * u, cz0 + F.uz * u, 0.75, 0.65, yb, H - 2.4, pie, 12, true); }
        M.caja(F.mx + F.nx * 2.4, F.mz + F.nz * 2.4, F.an, (n - 1) / 2 * sep + 1.8, 3.0, H - 2.4, H + 0.4, pie); M.caja(F.mx + F.nx * 2.0, F.mz + F.nz * 2.0, F.an, (n - 1) / 2 * sep + 1.4, 2.6, H + 0.4, H + 3.4, pie);   /* entablamento y ático */
        M.caja(F.mx + F.nx * 2.4, F.mz + F.nz * 2.4, F.an, (n - 1) / 2 * sep + 2.2, 3.4, yb - 1, yb + 0.6, tono(0xb9b3a7)); } }   /* escalinata */
    else {   /* Estación del Norte (Príncipe Pío, 1882): ladrillo con piedra, pabellones en los extremos con mansarda de pizarra */
      const H = yb + 14, ladr = tono(0xa95c45), pie = tono(0xe3dccb);
      fachadas(M, P, yb, H, ladr, tono(0x34393c), 0, { piso: 5.5, paso: 3.8, bajo: 6.5, zocalo: 1.2, marco: pie, cornisa: pie, tejado: tono(0x6c7076) });
      const F = lado(25); if (F) for (const q of [F.a, F.b]) { const [tx, tz] = haciaDentro(q, P, 6); M.caja(tx, tz, F.an, 5.5, 5.5, H, H + 5, ladr); M.caja(tx, tz, F.an, 5.8, 5.8, H + 5, H + 5.5, pie); M.cil(tx, tz, 5.6, 1.2, H + 5.5, H + 10, pizarra, 4, true); M.cil(tx, tz, 0.4, 0.05, H + 10, H + 12, tono(0x2f3436), 6, true); }
      if (F) { M.caja(F.mx - F.nx * 0.2, F.mz - F.nz * 0.2, F.an, 6, 0.5, H - 1, H + 4, pie); M.caja(F.mx + F.nx * 0.35, F.mz + F.nz * 0.35, F.an, 1.3, 0.05, H + 0.4, H + 3.0, tono(0xf6f3ea)); } } }   /* el reloj sobre la puerta */
  return texturizarObra(M.out); }
function geoAlcala(P){ const E = ejeP(P), O = obraLocal(E.a), L = Math.max(E.L, 18), D = Math.max(1.6, Math.min(E.W, 4.5)), H = 15.5, gran = MAD.granito(), pie = MAD.piedra(), pie2 = tono(0xd9d1bf), osc = tono(0x3a3630);
  const huecos = [curvaArco(-3.0, 3.0, 6.8, 3.0, 16), curvaArco(-10.6, -5.4, 5.6, 2.6, 14), curvaArco(5.4, 10.6, 5.6, 2.6, 14), [[-17.2, 0], [-17.2, 6.0], [-14.0, 6.0], [-14.0, 0]], [[14.0, 0], [14.0, 6.0], [17.2, 6.0], [17.2, 0]]];
  const cont = [[-L, -1.5], [L, -1.5], [L, H], [-L, H]];
  for (const sg of [-1, 1]) O.cara(sg * D, cont, huecos, pie, sg);
  for (const h of huecos) { const um = (h[0][0] + h[h.length - 1][0]) / 2; for (let k = 0; k < h.length - 1; k++) { const [ua, ya] = h[k], [ub, yb] = h[k + 1]; O.quad([ua, ya, -D], [ub, yb, -D], [ub, yb, D], [ua, ya, D], pie2, [um, 2, 0]); } }
  for (const sg of [-1, 1]) O.quad([sg * L, -1.5, -D], [sg * L, -1.5, D], [sg * L, H, D], [sg * L, H, -D], pie, [0, H / 2, 0]);
  O.caja(-L - 0.2, L + 0.2, -1.5, 1.6, -D - 0.25, D + 0.25, gran);   /* zócalo de granito */
  /* v376: claves, impostas en los arranques y dinteles moldurados de los vanos rectos (antes los vanos eran cortes lisos) */
  for (const sg of [-1, 1]) { const f0 = sg > 0 ? D : -D - 0.14, f1 = sg > 0 ? D + 0.14 : -D;
    for (const [uc, r, ya] of [[0, 3.0, 6.8], [-8, 2.6, 5.6], [8, 2.6, 5.6]]) { O.caja(uc - 0.45, uc + 0.45, ya + r - 0.25, ya + r + 0.9, f0, f1, pie2);   /* clave */
      for (const s of [-1, 1]) O.caja(s > 0 ? uc + r : uc - r - 0.7, s > 0 ? uc + r + 0.7 : uc - r, ya - 0.3, ya, f0, f1, pie2); }   /* impostas */
    for (const s of [-1, 1]) { O.caja(s * 13.7 - (s > 0 ? 0 : 3.8), s * 13.7 + (s > 0 ? 3.8 : 0), 6.0, 6.5, sg > 0 ? D : -D - 0.2, sg > 0 ? D + 0.2 : -D, pie2); O.caja(s * 13.5 - (s > 0 ? 0 : 4.2), s * 13.5 + (s > 0 ? 4.2 : 0), 6.5, 6.8, sg > 0 ? D : -D - 0.3, sg > 0 ? D + 0.3 : -D, pie2); } }
  // columnas (levante, v>0) y pilastras (poniente)
  const ejes = [-18.6, -12.6, -11.6, -4.4, 4.4, 11.6, 12.6, 18.6].filter(u => Math.abs(u) < L);
  for (const u of ejes) { for (let s2 = 0; s2 < 10; s2++) { const a0 = s2 / 10 * Math.PI * 2, a1 = (s2 + 1) / 10 * Math.PI * 2, r = 0.55, c = D + 0.6;
      O.quad([u + Math.cos(a0) * r, 1.6, c + Math.sin(a0) * r], [u + Math.cos(a1) * r, 1.6, c + Math.sin(a1) * r], [u + Math.cos(a1) * r, H - 2.6, c + Math.sin(a1) * r], [u + Math.cos(a0) * r, H - 2.6, c + Math.sin(a0) * r], pie, [u, 5, c]); }
    O.caja(u - 0.75, u + 0.75, 1.6, 2.2, D, D + 1.35, pie2); O.caja(u - 0.75, u + 0.75, H - 2.9, H - 2.4, D, D + 1.35, pie2);   /* basa y capitel */
    O.caja(u - 0.55, u + 0.55, 1.6, H - 2.4, -D - 0.25, -D, pie2); }
  O.caja(-L - 0.3, L + 0.3, H - 2.4, H - 1.0, -D - 0.35, D + 1.45, pie2);   /* entablamento */
  O.caja(-L - 0.5, L + 0.5, H - 1.0, H - 0.5, -D - 0.5, D + 1.6, pie);   /* cornisa */
  // ático central con escudo y frontón; trofeos en los extremos
  O.caja(-6.5, 6.5, H - 0.5, H + 3.4, -D + 0.1, D - 0.1, pie); O.caja(-2.2, 2.2, H + 0.1, H + 3.0, D - 0.1, D + 0.1, osc); O.caja(-2.2, 2.2, H + 0.1, H + 3.0, -D - 0.1, -D + 0.1, osc);
  for (const sg of [-1, 1]) { const v = sg * (D - 0.1); O.tri([-7, H + 3.4, v], [7, H + 3.4, v], [0, H + 5.6, v], pie, [0, H + 4, 0]); }
  O.quad([-7, H + 3.4, -D + 0.1], [0, H + 5.6, -D + 0.1], [0, H + 5.6, D - 0.1], [-7, H + 3.4, D - 0.1], pie2, [0, H, 0]); O.quad([7, H + 3.4, -D + 0.1], [0, H + 5.6, -D + 0.1], [0, H + 5.6, D - 0.1], [7, H + 3.4, D - 0.1], pie2, [0, H, 0]);
  O.caja(-1.6, 1.6, H + 3.4, H + 6.4, -0.9, 0.9, pie2); O.caja(-0.9, 0.9, H + 6.4, H + 7.2, -0.6, 0.6, MAD.dorado());   /* escudo real y corona */
  for (const u of [-L + 2.5, -8.5, 8.5, L - 2.5]) { O.caja(u - 0.8, u + 0.8, H - 0.5, H + 0.6, -0.8, 0.8, pie2); O.caja(u - 0.5, u + 0.5, H + 0.6, H + 2.6, -0.5, 0.5, pie); O.caja(u - 0.25, u + 0.25, H + 2.6, H + 3.3, -0.25, 0.25, pie); }
  for (const u of [-4.2, 4.2]) { O.caja(u - 0.7, u + 0.7, H + 3.4, H + 5.2, -0.7, 0.7, pie2); }   /* figuras del ático */
  return texturizarObra(O.out); }
function geoCasetas(P, hR, sem){ const M = obraMadrid(), E = ejeP(P), ca = Math.cos(E.a), sa = Math.sin(E.a); let a = (sem | 0) || 7; const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  const COL = [0x8a5a34, 0x6f4a2c, 0x3f6b4a, 0x2f5d7a, 0x8c3a2e, 0xb08a3e, 0x5b6f3a, 0x7a6a58, 0x9a6a3a, 0x4a5a6a], W = Math.max(1.2, Math.min(E.W, 1.9)), n = Math.max(1, Math.round(E.L * 2 / 4.2)), paso = E.L * 2 / n;
  for (let i = 0; i < n; i++) { const u = -E.L + paso * (i + 0.5), cx = E.cx + u * ca, cz = E.cz + u * sa, hu = paso / 2 - 0.3;
    let y0 = Infinity; for (const [du, dv] of [[-hu, -W], [hu, -W], [-hu, W], [hu, W]]) y0 = Math.min(y0, hR(cx + du * ca - dv * sa, cz + du * sa + dv * ca)); y0 -= 0.25;
    const base = new THREE.Color(COL[Math.floor(rnd() * COL.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08), col = [base.r, base.g, base.b], osc = [base.r * 0.72, base.g * 0.72, base.b * 0.72], H = 2.5 + rnd() * 0.25;
    M.caja(cx, cz, E.a, hu, W, y0, y0 + H, col);
    for (let t = -hu + 0.22; t < hu; t += 0.3) for (const sg of [-1, 1]) M.caja(cx + t * ca - sg * (W + 0.015) * sa, cz + t * sa + sg * (W + 0.015) * ca, E.a, 0.018, 0.02, y0 + 0.35, y0 + H - 0.1, osc, true);   /* juntas de las tablas */
    for (const sg of [-1, 1]) { const vx = -sg * (W + 0.03) * sa, vz = sg * (W + 0.03) * ca; M.caja(cx + vx, cz + vz, E.a, hu - 0.25, 0.03, y0 + 0.9, y0 + 1.9, tono(0xd8cdb4, (rnd() - 0.5) * 0.1), true); }   /* la tapa del mostrador, abierta con los libros */
    M.caja(cx, cz, E.a, hu + 0.15, W + 0.35, y0 + H, y0 + H + 0.14, tono(0x4a3a2e)); M.caja(cx, cz, E.a, hu + 0.05, W - 0.2, y0 + H + 0.14, y0 + H + 0.42, osc); }
  return geoFin(M.out); }
function geoLago(P, hR){ const M = obraMadrid(), hs = P.map(([x, z]) => hR(x, z)).filter(Number.isFinite).sort((a, b) => a - b); if (hs.length < 3) return null; const hMin = hs[0], hMax = hs[hs.length - 1], nv = hs[Math.floor(hs.length / 4)];
  let ar = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (hMax - hMin > 4 && Math.abs(ar) / 2 < 3000) return null;
  M.pretil(P, hMin - 1.2, nv + 0.12, 0.35, tono(0x9a9282)); M.lamina(P, nv - 0.08, MAD.agua()); return geoFin(M.out); }
function geoEstanque(agua, mon, hR){ const M = obraMadrid(); let hMax = -Infinity, hMin = Infinity; for (const [x, z] of agua) { const h = hR(x, z); hMax = Math.max(hMax, h); hMin = Math.min(hMin, h); } const y0 = hMax + 0.1; hMin += 1.3;   /* 22-dic: medido, el terreno sube 0,8-1,4 m en los últimos metros de la orilla y tapaba el agua junto a la valla */
  /* v276 (Carlos: «el lago del Retiro está un poco elevado, debería estar hundido»): el agua a ras de la orilla más baja y el pretil, poco más alto */
  M.pretil(agua, hMin - 1.5, hMin + 0.45, 0.7, MAD.piedra()); M.lamina(agua, hMin - 0.05, MAD.agua());
  // barcas de remo (las del Retiro, de madera con el número a proa), cada una en su sitio
  { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of agua) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const dentro = (x, z) => { let c = false; for (let i = 0, j = agua.length - 1; i < agua.length; j = i++) { const a = agua[i], b = agua[j]; if (((a[1] > z) !== (b[1] > z)) && (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; };
    let sem = 1868; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; }, casco = tono(0x8a5a32), borde = tono(0xe9e2cf), remo = tono(0x6b4a2a), ropa = [tono(0xb8322c), tono(0x2c5ea8), tono(0xe8c23a), tono(0xf2f2ee), tono(0x3d7a3a)];
    for (let k = 0, n = 0; k < 400 && n < 34; k++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!dentro(x, z) || !dentro(x + 6, z) || !dentro(x - 6, z) || !dentro(x, z + 6) || !dentro(x, z - 6)) continue; n++;
      const a = rnd() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), y = hMin + 0.05, P = (u, h, v) => [x + u * ca - v * sa, y + h, z + u * sa + v * ca], ref = [x, y + 3, z];
      const S = [[-1.9, 0], [-1.3, 0.62], [1.3, 0.62], [2.0, 0]], Sb = S.map(([u, v]) => [u * 0.85, v * 0.7]);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const [ua, va] = S[i], [ub, vb] = S[i + 1], [uc, vc] = Sb[i], [ud, vd] = Sb[i + 1]; M.quad(P(ua, 0.45, s * va), P(ub, 0.45, s * vb), P(ud, -0.1, s * vd), P(uc, -0.1, s * vc), casco, [x, y + 0.2, z]); M.quad(P(ua, 0.45, s * va), P(ub, 0.45, s * vb), P(ub, 0.5, s * vb), P(ua, 0.5, s * va), borde, ref); }
      M.quad(P(-1.6, 0.25, -0.5), P(1.6, 0.25, -0.5), P(1.6, 0.25, 0.5), P(-1.6, 0.25, 0.5), tono(0x6e4a2c), [x, y - 2, z]);
      const r = ropa[Math.floor(rnd() * ropa.length)]; M.caja(P(0.1, 0, 0)[0], P(0.1, 0, 0)[2], a, 0.22, 0.28, y + 0.4, y + 1.15, r); M.cil(P(0.1, 0, 0)[0], P(0.1, 0, 0)[2], 0.14, 0.13, y + 1.15, y + 1.45, tono(0xd9a98a), 6, true);
      for (const s of [-1, 1]) { const A = P(0.1, 0.55, s * 0.5), B = P(0.5, 0.0, s * 1.9); M.caja((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, a + s * 1.35, 0.85, 0.03, y + 0.05, y + 0.6, remo, true); } } }
  if (mon && mon.length > 2) { const [mx, mz] = centroP(mon), [ax, az] = centroP(agua);
    /* v274b (Carlos: «¿ha quedado así torcido?»): de frente a la orilla más cercana, en perpendicular, y con la escalinata llegando justo al agua */
    let dE = Infinity, dx = 1, dz = 0; for (let i = 0; i < agua.length; i++) { const p = agua[i], q = agua[(i + 1) % agua.length], ex = q[0] - p[0], ez = q[1] - p[1], L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((mx - p[0]) * ex + (mz - p[1]) * ez) / L2)), d = Math.hypot(p[0] + ex * t - mx, p[1] + ez * t - mz);
      if (d < dE) { dE = d; const L = Math.sqrt(L2); let nx = -ez / L, nz = ex / L; if (nx * (ax - mx) + nz * (az - mz) < 0) { nx = -nx; nz = -nz; } dx = nx; dz = nz; } }
    /* v381 (Carlos: «el monumento de Alfonso XII ha de estar paralelo al Estanque, no oblicuo»): de frente al lado largo del rectángulo mínimo del Estanque (281 × 136 m, girado unos 16,6°), no a un trozo de orilla (en una curva salía girado) */
    { let mejor = null; for (let i = 0; i < agua.length; i++) { const p = agua[i], q = agua[(i + 1) % agua.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.5) continue; const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [x, z] of agua) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!mejor || A < mejor.A) mejor = { A, ux: (u1 - u0) >= (v1 - v0) ? ux : -uz, uz: (u1 - u0) >= (v1 - v0) ? uz : ux }; }   /* rectángulo mínimo: el lado largo */
      let nx = -mejor.uz, nz = mejor.ux; if (nx * (ax - mx) + nz * (az - mz) < 0) { nx = -nx; nz = -nz; } dx = nx; dz = nz; }
    const yb = Math.max(hR(mx, mz), y0) + 0.3, a = Math.atan2(dz, dx), pie = MAD.piedra(), pie2 = tono(0xd8d0bc), gr = MAD.granito(), br = MAD.bronce(), brv = MAD.bronceVerde();
    const en = (u, v) => [mx + u * dx - v * dz, mz + u * dz + v * dx];   /* u: hacia el agua; v: de lado */
    // gran plataforma y escalinata que baja hasta el agua, con leones en sus pedestales a los lados
    const uE = Math.max(14, dE), u0 = -36; { const [px, pz] = en((u0 + uE - 6.3) / 2, 0); M.caja(px, pz, a, (uE - 6.3 - u0) / 2, 46, yb - 3, yb + 1.4, pie2); }
    for (let k = 0; k < 7; k++) { const [px, pz] = en(uE - 6.3 + 0.45 + k * 0.9, 0); M.caja(px, pz, a, 0.45, 26 - k * 0.5, y0 - 0.4, yb + 1.4 - (k + 1) * (yb + 1.8 - y0) / 8, pie2); }
    for (const s of [-1, 1]) for (const u of [uE - 14, uE - 7]) { const [lx, lz] = en(u, s * (u > uE - 10 ? 27 : 24)); M.caja(lx, lz, a, 1.4, 1.4, yb + 1.4, yb + 3.4, pie); M.caja(lx, lz, a, 1.6, 0.7, yb + 3.4, yb + 4.6, br); const [hx, hz] = en(u + 1.4, s * (u > uE - 10 ? 27 : 24)); M.caja(hx, hz, a, 0.55, 0.55, yb + 3.9, yb + 5.2, br); }
    // columnata en semicírculo detrás, abierta hacia el agua: 26 columnas toscanas, entablamento y balaustrada; templetes en los extremos
    const R = 31, n = 26, [cxR, czR] = en(-4, 0), hC = 12;
    for (let k = 0; k <= n; k++) { const t = a + Math.PI / 2 + k / n * Math.PI, px = cxR + Math.cos(t) * R, pz = czR + Math.sin(t) * R; M.caja(px, pz, t, 0.9, 0.9, yb + 1.4, yb + 2.4, pie2); M.cil(px, pz, 0.65, 0.55, yb + 2.4, yb + 1.4 + hC, pie, 10); M.caja(px, pz, t, 0.85, 0.85, yb + 1.4 + hC, yb + 2.0 + hC, pie2);
      if (k < n) { const t2 = a + Math.PI / 2 + (k + 1) / n * Math.PI, qx = cxR + Math.cos(t2) * R, qz = czR + Math.sin(t2) * R, L = Math.hypot(qx - px, qz - pz), an = Math.atan2(qz - pz, qx - px), mx2 = (px + qx) / 2, mz2 = (pz + qz) / 2;
        M.caja(mx2, mz2, an, L / 2 + 0.45, 1.0, yb + 2.0 + hC, yb + 3.6 + hC, pie2); M.caja(mx2, mz2, an, L / 2 + 0.5, 1.15, yb + 3.6 + hC, yb + 4.0 + hC, pie);
        for (let b = 0; b < 4; b++) { const f = (b + 0.5) / 4, bx = px + (qx - px) * f, bz = pz + (qz - pz) * f; M.cil(bx, bz, 0.14, 0.18, yb + 4.0 + hC, yb + 4.9 + hC, pie, 6); }
        M.caja(mx2, mz2, an, L / 2 + 0.5, 0.35, yb + 4.9 + hC, yb + 5.15 + hC, pie); } }
    for (const s of [-1, 1]) { const t = a + Math.PI / 2 + (s < 0 ? 0 : Math.PI), px = cxR + Math.cos(t) * R, pz = czR + Math.sin(t) * R;
      M.caja(px, pz, a, 3.2, 3.2, yb + 1.4, yb + 5.6 + hC, pie2); M.caja(px, pz, a, 3.5, 3.5, yb + 5.6 + hC, yb + 6.2 + hC, pie); M.caja(px, pz, a, 1.5, 1.0, yb + 6.2 + hC, yb + 9.0 + hC, br); M.caja(px, pz, a, 0.6, 0.5, yb + 9.0 + hC, yb + 10.2 + hC, br); }
    // el monumento: basamento con grupos escultóricos, cuerpo con relieves, columna y la estatua ecuestre (unos 30 m en total)
    M.caja(mx, mz, a, 8.5, 8.5, yb + 1.4, yb + 5.0, gr); M.caja(mx, mz, a, 9.0, 9.0, yb + 5.0, yb + 5.5, pie);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const [gx, gz] = [mx + s * 6.2 * Math.cos(a) - t * 6.2 * Math.sin(a), mz + s * 6.2 * Math.sin(a) + t * 6.2 * Math.cos(a)]; M.caja(gx, gz, a, 1.6, 1.6, yb + 5.5, yb + 7.5, pie); M.caja(gx, gz, a, 0.8, 0.7, yb + 7.5, yb + 9.8, brv); M.cil(gx, gz, 0.35, 0.3, yb + 9.8, yb + 10.5, brv, 8, true); }
    M.caja(mx, mz, a, 5.2, 5.2, yb + 5.5, yb + 12.5, pie); for (const s of [-1, 1]) { const [fx, fz] = en(s * 5.25, 0); M.caja(fx, fz, a, 0.1, 3.6, yb + 7, yb + 11, brv); const [gx, gz] = en(0, s * 5.25); M.caja(gx, gz, a, 3.6, 0.1, yb + 7, yb + 11, brv); }
    M.caja(mx, mz, a, 5.6, 5.6, yb + 12.5, yb + 13.3, pie2); M.caja(mx, mz, a, 3.4, 3.4, yb + 13.3, yb + 23.0, pie); M.caja(mx, mz, a, 3.9, 3.9, yb + 23.0, yb + 24.0, pie2);
    const yE = yb + 24.0, h2 = 1.4, br2 = br; M.caja(mx, mz, a, 2.4, 0.8, yE + 1.7, yE + 3.5, br2);   /* caballo: cuerpo, patas, cuello y cabeza */
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const [lx, lz] = en(s * 1.8, t * 0.5); M.caja(lx, lz, a, 0.22, 0.22, yE, yE + 1.9, br2); }
    { const [nx, nz] = en(2.6, 0); M.caja(nx, nz, a + 0.0, 0.7, 0.45, yE + 3.0, yE + 4.6, br2); const [hx, hz] = en(3.3, 0); M.caja(hx, hz, a, 0.75, 0.38, yE + 4.2, yE + 5.0, br2); const [cx2, cz2] = en(-2.6, 0); M.caja(cx2, cz2, a, 0.35, 0.2, yE + 1.6, yE + 3.4, br2); }
    { const [rx, rz] = en(-0.2, 0); M.caja(rx, rz, a, 0.55, 0.45, yE + 3.5, yE + 5.6, br2); M.cil(rx, rz, 0.3, 0.28, yE + 5.6, yE + 6.2, br2, 8, true); for (const s of [-1, 1]) { const [px, pz] = en(-0.1, s * 0.75); M.caja(px, pz, a, 0.2, 0.18, yE + 2.4, yE + 3.8, br2); } } }
  return geoFin(M.out); }
function geoCristal(P, agua, hR){ const M = obraMadrid(), E = ejeP(P), [cx, cz] = [E.cx, E.cz]; let hMin = Infinity; for (const [x, z] of P) hMin = Math.min(hMin, hR(x, z)); const yb = hMin, cr = MAD.cristal(), hi = MAD.hierro(), lad = tono(0xb46a4a), pie = MAD.piedra();
  // cuerpo bajo: el contorno real levantado 1,4 m de zócalo y 6 m de cristal, con montantes de hierro cada 1,6 m
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const ref = [cx, yb + 3, cz];
    M.quad([a[0], yb - 1, a[1]], [b[0], yb - 1, b[1]], [b[0], yb + 1.4, b[1]], [a[0], yb + 1.4, a[1]], lad, ref); M.quad([a[0], yb + 1.4, a[1]], [b[0], yb + 1.4, b[1]], [b[0], yb + 7.4, b[1]], [a[0], yb + 7.4, a[1]], cr, ref);
    const n = Math.max(1, Math.round(L / 1.2)), an = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; M.caja(x, z, an, 0.08, 0.12, yb + 1.4, yb + 7.6, hi); }
    for (const yy of [yb + 1.4, yb + 3.4, yb + 5.4, yb + 7.4]) M.caja((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, an, L / 2, 0.1, yy, yy + 0.14, hi); }
  M.lamina(P, yb + 7.4, tono(0xd3e2e7)); M.pretil(P, yb + 7.3, yb + 7.8, 0.25, hi);
  // nave central con bóveda de cañón y cúpula sobre tambor
  const Ln = E.L * 0.85, Wn = Math.min(E.W * 0.55, 9), ca = Math.cos(E.a), sa = Math.sin(E.a), Pn = (u, y, v) => [cx + u * ca - v * sa, y, cz + u * sa + v * ca], y1 = yb + 7.4, y2 = yb + 12.5;
  for (const s of [-1, 1]) { M.quad(Pn(-Ln, y1, s * Wn), Pn(Ln, y1, s * Wn), Pn(Ln, y2, s * Wn), Pn(-Ln, y2, s * Wn), cr, [cx, y1, cz]); for (let u = -Ln; u <= Ln; u += 1.6) { const p = Pn(u, 0, s * Wn); M.caja(p[0], p[2], E.a, 0.07, 0.1, y1, y2, hi); } }
  const m = 8; for (let k = 0; k < m; k++) { const t0 = k / m * Math.PI, t1 = (k + 1) / m * Math.PI, v0 = Math.cos(t0) * Wn, v1 = Math.cos(t1) * Wn, h0 = y2 + Math.sin(t0) * Wn * 0.75, h1 = y2 + Math.sin(t1) * Wn * 0.75;
    M.quad(Pn(-Ln, h0, v0), Pn(Ln, h0, v0), Pn(Ln, h1, v1), Pn(-Ln, h1, v1), cr, [cx, y2 - 2, cz]); }
  for (const s of [-1, 1]) for (let k = 0; k < m; k++) { const t0 = k / m * Math.PI, t1 = (k + 1) / m * Math.PI; M.tri(Pn(s * Ln, y2, 0), Pn(s * Ln, y2 + Math.sin(t0) * Wn * 0.75, Math.cos(t0) * Wn), Pn(s * Ln, y2 + Math.sin(t1) * Wn * 0.75, Math.cos(t1) * Wn), cr, [cx, y2, cz]);
    M.quad(Pn(s * Ln, y1, -Wn), Pn(s * Ln, y1, Wn), Pn(s * Ln, y2, Wn), Pn(s * Ln, y2, -Wn), cr, [cx, y1, cz]); }
  for (let u = -Ln; u <= Ln; u += 3.2) for (let k = 0; k < m; k++) { const t0 = k / m * Math.PI, t1 = (k + 1) / m * Math.PI, A = Pn(u, y2 + Math.sin(t0) * Wn * 0.75 + 0.05, Math.cos(t0) * Wn), B = Pn(u, y2 + Math.sin(t1) * Wn * 0.75 + 0.05, Math.cos(t1) * Wn); M.caja((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, E.a + Math.PI / 2, Math.hypot(A[0] - B[0], A[2] - B[2]) / 2, 0.06, Math.min(A[1], B[1]), Math.max(A[1], B[1]) + 0.12, hi); }
  const yc = y2 + Wn * 0.75; M.cil(cx, cz, 5.2, 5.2, yc - 2, yc + 1.6, cr, 16); for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2; M.caja(cx + Math.cos(t) * 5.25, cz + Math.sin(t) * 5.25, t, 0.08, 0.08, yc - 2, yc + 1.6, hi); }
  M.cupula(cx, cz, 5.4, yc + 1.6, 4.6, cr, 16); M.cil(cx, cz, 0.7, 0.4, yc + 6.1, yc + 7.4, hi, 8, true);
  // pórtico de entrada con columnas jónicas, hacia el estanque
  if (agua && agua.length > 2) { const [ax, az] = centroP(agua); let dx = ax - cx, dz = az - cz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; let ext = 0; for (const [x, z] of P) ext = Math.max(ext, (x - cx) * dx + (z - cz) * dz);
    const px = cx + dx * (ext + 2.5), pz = cz + dz * (ext + 2.5), an = Math.atan2(dz, dx); M.caja(px, pz, an, 3, 6, yb - 1, yb + 1.0, pie);
    for (const t of [-4.5, -1.5, 1.5, 4.5]) M.cil(px + dx * 2 - dz * t, pz + dz * 2 + dx * t, 0.35, 0.32, yb + 1.0, yb + 7.2, pie, 8);
    M.caja(px, pz, an, 3, 6.2, yb + 7.2, yb + 8.4, pie); for (const s of [-1, 1]) M.tri([px - dz * 6.2 + dx * 3 * s, yb + 8.4, pz + dx * 6.2 + dz * 3 * s], [px + dz * 6.2 + dx * 3 * s, yb + 8.4, pz - dx * 6.2 + dz * 3 * s], [px + dx * 3 * s, yb + 10.4, pz + dz * 3 * s], pie, [px, yb + 8, pz]);
    let hA = Infinity; for (const [x, z] of agua) hA = Math.min(hA, hR(x, z)); M.pretil(agua, hA - 1.2, hA + 0.35, 0.45, pie); M.lamina(agua, hA - 0.05, MAD.agua()); }   /* v276: hundido, a ras de la orilla más baja */
  return geoFin(M.out); }
/* 28-dic (Carlos: «las vallas de Campo del Moro están rotas, faltan trozos»): la verja venía en 9 trozos sueltos con huecos de 10 a 72 m entre uno y el siguiente (el mayor, en la Cuesta de San Vicente); se unen los consecutivos */
function unirVerja(h, L){ if (h.tipo !== 'verja' || !/Campo del Moro/.test(h.nombre || '') || window.VERJA_SUELTA) return L; const R = []; for (const l of L) { const u = R[R.length - 1], a = u && u[u.length - 1], b = l[0]; if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 80) u.push(...l); else R.push(l.slice()); } return R; }
function geoVerja(lineas0, hR, cerca, puerta, apartar){ const M = obraMadrid(), gr = MAD.granito(), hi = MAD.hierro(), pie = MAD.piedra();
  /* v378 (Carlos: «la valla del Retiro sale desordenada»): en la v377 sólo se apartaban los tramos largos dentro de la franja y quedaban escalones; ahora cada punto
     de una valla que va paralela a la calle y queda más cerca que el borde de la acera se pone en ese borde; los que la cruzan siguen abriendo puerta */
  if (puerta && apartar) lineas0 = lineas0.map(L => { const P = [L[0]]; for (let i = 1; i < L.length; i++) { const [x1, z1] = L[i - 1], [x2, z2] = L[i], n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.5)); for (let k = 1; k <= n; k++) P.push([x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n]); }
    return P.map(([x, z], k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = apartar(x, z); if (!r || !r.p) return [x, z];
      const par = Math.abs(((b[0] - a[0]) * r.tx + (b[1] - a[1]) * r.tz) / dl); return par > 0.6 ? r.p : [x, z]; }); });
  /* v284 (Carlos: «al salir del Retiro la valla ocupa el camino y los corredores la atraviesan»): donde la ruta cruza la valla se abre una puerta (hueco con dos pilares de piedra) */
  const lineas = []; for (const L of lineas0) { if (!puerta) { lineas.push(L); continue; } let run = [];
    const cierra = () => { if (run.length > 1) lineas.push(run); run = []; }, pilar = (x, z, y) => { M.caja(x, z, 0, 0.5, 0.5, y - 0.8, y + 3.0, pie); M.caja(x, z, 0, 0.6, 0.6, y + 3.0, y + 3.25, pie); };
    for (let i = 1; i < L.length; i++) { const [x1, z1] = L[i - 1], [x2, z2] = L[i], len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(len / 1.5));
      for (let k = 0; k < n; k++) { const xa = x1 + (x2 - x1) * k / n, za = z1 + (z2 - z1) * k / n, xb = x1 + (x2 - x1) * (k + 1) / n, zb = z1 + (z2 - z1) * (k + 1) / n;
        if (puerta((xa + xb) / 2, (za + zb) / 2)) { if (run.length) { const [px, pz] = run[run.length - 1]; pilar(px, pz, hR(px, pz)); } cierra(); continue; }
        if (!run.length) { if (k > 0 || i > 1) pilar(xa, za, hR(xa, za)); run.push([xa, za]); } run.push([xb, zb]); } }
    cierra(); }
  for (const L of lineas) { let acc = 0;
    for (let i = 1; i < L.length; i++) { const [x1, z1] = L[i - 1], [x2, z2] = L[i], len = Math.hypot(x2 - x1, z2 - z1); if (len < 0.2) continue; if (cerca && !cerca((x1 + x2) / 2, (z1 + z2) / 2)) { acc += len; continue; }
      const ang = Math.atan2(z2 - z1, x2 - x1), ya = hR(x1, z1), yb = hR(x2, z2), ym = Math.min(ya, yb);
      M.caja((x1 + x2) / 2, (z1 + z2) / 2, ang, len / 2 + 0.2, 0.3, ym - 0.8, Math.max(ya, yb) + 0.55, gr);
      const n = Math.max(1, Math.round(len / 1.1)), y0 = Math.max(ya, yb) + 0.55;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t; M.caja(x, z, ang, 0.03, 0.03, y0, y0 + 2.0, hi, true); M.cil(x, z, 0.05, 0.0, y0 + 2.0, y0 + 2.25, hi, 4); }
      M.caja((x1 + x2) / 2, (z1 + z2) / 2, ang, len / 2, 0.04, y0 + 1.75, y0 + 1.85, hi); M.caja((x1 + x2) / 2, (z1 + z2) / 2, ang, len / 2, 0.04, y0 + 0.2, y0 + 0.28, hi);
      acc += len; if (acc > 24) { acc = 0; M.caja(x2, z2, ang, 0.45, 0.45, yb - 0.8, yb + 3.0, pie); M.caja(x2, z2, ang, 0.55, 0.55, yb + 3.0, yb + 3.25, pie); } } }
  return geoFin(M.out); }
function geoFuente(P, cual, hR){ const M = obraMadrid(), [cx, cz] = centroP(P), E = ejeP(P); let hMax = -Infinity; for (const [x, z] of P) hMax = Math.max(hMax, hR(x, z)); const y0 = hMax + 0.05;
  M.pretil(P, y0 - 1.2, y0 + 0.55, 0.5, MAD.piedra()); M.lamina(P, y0 + 0.3, MAD.agua());
  const a = E.a, u = (du, dv) => [cx + du * Math.cos(a) - dv * Math.sin(a), cz + du * Math.sin(a) + dv * Math.cos(a)], mar = MAD.marmol(), br = MAD.bronce();
  /* v286 (Carlos: «¿puedes hacer las fuentes de Cibeles y Neptuno un poco más grandes y detalladas?»): un 40 % más grandes, con ruedas de verdad, leones y caballos marinos con patas, cabeza y melena o cola,
     las figuras con brazos, corona y tridente, y chorros de agua */
  const W = (du, dv, y) => { const [x, z] = u(du, dv); return [x, y, z]; }, B = (du, dv, hu, hv, ya, yb, col, ang) => { const [x, z] = u(du, dv); M.caja(x, z, a + (ang || 0), hu, hv, ya, yb, col); },
    Cy = (du, dv, r0, r1, ya, yb, col, n) => { const [x, z] = u(du, dv); M.cil(x, z, r0, r1, ya, yb, col, n || 10, true); },
    bola = (du, dv, y, r, col) => { Cy(du, dv, r * 0.5, r, y - r, y, col, 9); Cy(du, dv, r, r * 0.5, y, y + r, col, 9); },
    rueda = (du, dv, y, R, col) => { const n = 16; for (const e of [-0.09, 0.09]) for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, c = W(du, dv + e, y), p0 = W(du + Math.cos(a0) * R, dv + e, y + Math.sin(a0) * R), p1 = W(du + Math.cos(a1) * R, dv + e, y + Math.sin(a1) * R);
        if (e > 0) M.tri(c, p0, p1, col, W(du, dv - 1, y)); else M.tri(c, p1, p0, col, W(du, dv + 1, y)); }
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2; M.quad(W(du + Math.cos(a0) * R, dv - 0.09, y + Math.sin(a0) * R), W(du + Math.cos(a1) * R, dv - 0.09, y + Math.sin(a1) * R), W(du + Math.cos(a1) * R, dv + 0.09, y + Math.sin(a1) * R), W(du + Math.cos(a0) * R, dv + 0.09, y + Math.sin(a0) * R), col, W(du, dv, y)); }
      Cy(du, dv, 0.18, 0.18, y - 0.05, y + 0.05, col, 8); },
    chorro = (du, dv, y, h, ag) => { Cy(du, dv, 0.05, 0.03, y, y + h, ag, 6); Cy(du, dv, 0.25, 0.05, y + h - 0.05, y + h + 0.35, ag, 8); },
    rocas = (R, ya, yb, col, sem) => { let q = sem; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; for (let k = 0; k < 14; k++) { const ang = k / 14 * Math.PI * 2 + r() * 0.3, rr = R * (0.75 + r() * 0.2); Cy(Math.cos(ang) * rr, Math.sin(ang) * rr, 0.7 + r() * 0.5, 0.35 + r() * 0.3, ya, yb + r() * 0.5, col, 7); } };
  if (cual === 'cibeles') { /* Cibeles en su carro tirado por dos leones, mirando a la calle de Alcalá */
    const K = 1.4, roca = tono(0x9c968a), ag = MAD.aguaClara();
    Cy(0, 0, 5.5 * K, 4.8 * K, y0 - 0.5, y0 + 0.9, roca, 16); Cy(0, 0, 4.0 * K, 3.4 * K, y0 + 0.9, y0 + 1.5, roca, 14); rocas(3.6 * K, y0 + 0.8, y0 + 1.9, roca, 4711);
    const yb = y0 + 1.5;   /* el carro: caja con frente curvo y dos ruedas grandes */
    B(-1.2, 0, 1.3, 1.0, yb + 0.9, yb + 2.0, mar); B(-0.2, 0, 0.35, 0.9, yb + 0.9, yb + 2.4, mar); B(-2.4, 0, 0.12, 1.0, yb + 1.2, yb + 2.6, mar);
    for (const sg of [-1, 1]) rueda(-1.4, sg * 1.18, yb + 1.15, 1.1, mar);
    B(0.9, 0, 1.2, 0.08, yb + 1.25, yb + 1.4, mar);   /* lanza */
    for (const sg of [-1, 1]) { const v = sg * 0.85;   /* leones: cuerpo, pecho, cabeza con melena, cuatro patas y cola */
      B(2.4, v, 1.1, 0.42, yb + 0.85, yb + 1.75, mar); B(3.3, v, 0.45, 0.5, yb + 1.0, yb + 2.15, mar); bola(3.85, v, yb + 2.35, 0.55, mar); B(4.3, v, 0.22, 0.22, yb + 2.1, yb + 2.45, mar);
      for (const [pu, pv] of [[1.6, -0.25], [1.6, 0.25], [3.3, -0.3], [3.3, 0.3]]) B(pu, v + pv, 0.14, 0.12, yb, yb + 1.0, mar);
      B(1.05, v, 0.45, 0.06, yb + 1.3, yb + 1.45, mar, sg * 0.4); bola(0.6, v + sg * 0.15, yb + 1.45, 0.14, mar); }
    /* la diosa sentada: falda, torso, brazos con el cetro y la llave, cabeza y corona de torres */
    Cy(-1.3, 0, 0.95, 0.65, yb + 2.0, yb + 3.2, mar, 12); B(-1.3, 0, 0.45, 0.55, yb + 3.2, yb + 4.4, mar); bola(-1.3, 0, yb + 4.75, 0.33, mar);
    Cy(-1.3, 0, 0.36, 0.42, yb + 5.0, yb + 5.5, mar, 10); for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2; B(-1.3 + Math.cos(t) * 0.38, Math.sin(t) * 0.38, 0.06, 0.06, yb + 5.5, yb + 5.72, mar); }
    B(-0.9, 0.6, 0.12, 0.12, yb + 3.4, yb + 4.3, mar); B(-0.75, 0.68, 0.05, 0.05, yb + 3.2, yb + 6.3, MAD.bronce()); bola(-0.75, 0.68, yb + 6.4, 0.11, MAD.dorado());   /* cetro */
    B(-0.85, -0.62, 0.12, 0.12, yb + 3.4, yb + 4.1, mar); B(-0.55, -0.7, 0.2, 0.06, yb + 3.9, yb + 4.05, MAD.bronce());   /* llave */
    for (const [cu, cv] of [[4.6, 2.6], [4.6, -2.6], [-4.5, 2.4], [-4.5, -2.4], [0, 3.9], [0, -3.9]]) chorro(cu, cv, y0 + 0.3, 1.6, ag); }
  else if (cual === 'neptuno') { /* Neptuno de pie en su concha, tirada por dos caballos marinos, con el tridente y una serpiente; delfines y focas alrededor */
    const K = 1.4, roca = tono(0x9c968a), ag = MAD.aguaClara();
    Cy(0, 0, 3.6 * K, 3.2 * K, y0 - 0.5, y0 + 0.8, roca, 16); rocas(2.8 * K, y0 + 0.7, y0 + 1.5, roca, 1786);
    const yb = y0 + 1.2;
    Cy(-0.5, 0, 0.6, 1.5, yb, yb + 1.1, mar, 12); for (let k = 0; k < 9; k++) { const t = (k / 8 - 0.5) * Math.PI * 0.9; B(-0.5 - Math.cos(t) * 1.2, Math.sin(t) * 1.2, 0.07, 0.07, yb + 0.5, yb + 1.35, mar, t); }   /* la concha y sus estrías */
    for (const sg of [-1, 1]) { const v = sg * 0.7;   /* caballos marinos: pecho, cuello, cabeza, patas delanteras y cola de pez enroscada */
      B(1.6, v, 0.6, 0.35, yb + 0.4, yb + 1.3, mar); B(2.2, v, 0.22, 0.25, yb + 1.1, yb + 2.0, mar, 0.4); B(2.55, v, 0.38, 0.17, yb + 1.85, yb + 2.2, mar); B(2.3, v, 0.08, 0.05, yb + 2.2, yb + 2.45, mar);
      for (const pv of [-0.18, 0.18]) B(2.4, v + pv, 0.09, 0.08, yb + 0.3, yb + 1.0, mar, -0.5);
      for (let k = 0; k < 5; k++) { const t = k / 4; B(1.0 - t * 1.0, v + sg * Math.sin(t * 3) * 0.3, 0.25 * (1 - t * 0.6), 0.2 * (1 - t * 0.6), yb + 0.2 + t * 0.4, yb + 0.6 + t * 0.6, mar); } }
    /* Neptuno: piernas, faldón, torso, cabeza con barba y corona, brazo con el tridente */
    for (const pv of [-0.22, 0.22]) B(-0.5, pv, 0.16, 0.16, yb + 1.1, yb + 2.4, mar); Cy(-0.5, 0, 0.55, 0.42, yb + 2.0, yb + 2.7, mar, 10); B(-0.5, 0, 0.32, 0.45, yb + 2.7, yb + 3.8, mar);
    bola(-0.5, 0, yb + 4.15, 0.27, mar); B(-0.38, 0, 0.12, 0.14, yb + 3.85, yb + 4.05, mar); Cy(-0.5, 0, 0.26, 0.3, yb + 4.35, yb + 4.6, MAD.dorado(), 8);
    B(-0.4, 0.55, 0.1, 0.1, yb + 3.3, yb + 4.5, mar); B(-0.35, 0.62, 0.04, 0.04, yb + 1.3, yb + 6.0, MAD.bronce()); for (const pv of [-0.14, 0, 0.14]) B(-0.35, 0.62 + pv, 0.03, 0.03, yb + 5.9, yb + 6.5, MAD.bronce()); B(-0.35, 0.62, 0.03, 0.17, yb + 5.88, yb + 5.95, MAD.bronce());
    B(-0.2, -0.5, 0.1, 0.1, yb + 3.0, yb + 3.8, mar); for (let k = 0; k < 6; k++) B(-0.1 + k * 0.08, -0.6 - Math.sin(k) * 0.08, 0.07, 0.06, yb + 2.4 - k * 0.12, yb + 2.6 - k * 0.12, MAD.bronceVerde());   /* la serpiente */
    for (const [du, dv, ang] of [[0.5, 2.9, 0], [0.5, -2.9, Math.PI], [-3.4, 1.8, 0.6], [-3.4, -1.8, -0.6]]) { B(du, dv, 0.55, 0.2, y0 + 0.5, y0 + 1.0, mar, ang); B(du + 0.6, dv, 0.15, 0.25, y0 + 0.7, y0 + 1.1, mar, ang); chorro(du - 0.4, dv, y0 + 0.9, 1.3, ag); } }
  else if (cual === 'angel') { /* fuente del Ángel Caído: tazas de granito, pedestal alto con mascarones y el ángel de bronce */
    M.cil(cx, cz, 3.0, 2.6, y0, y0 + 0.9, MAD.granito(), 8, true); M.cil(cx, cz, 2.0, 1.8, y0 + 0.9, y0 + 2.2, MAD.granito(), 8, true);
    M.cil(cx, cz, 1.2, 1.0, y0 + 2.2, y0 + 7.0, MAD.granito(), 8, true); M.cil(cx, cz, 1.35, 1.35, y0 + 7.0, y0 + 7.6, MAD.piedra(), 8, true);
    for (let k = 0; k < 4; k++) { const ang = k / 4 * Math.PI * 2 + Math.PI / 8; M.caja(cx + Math.cos(ang) * 1.15, cz + Math.sin(ang) * 1.15, ang, 0.2, 0.35, y0 + 3.0, y0 + 3.8, br); }
    M.caja(cx, cz, a, 0.45, 0.35, y0 + 7.6, y0 + 9.4, br); M.cil(cx + 0.15, cz, 0.22, 0.2, y0 + 9.4, y0 + 9.85, br, 8, true);
    for (const s of [-1, 1]) { const b = [cx, y0 + 9.0, cz], w1 = [cx + s * 1.9 * Math.cos(a + 0.3), y0 + 10.6, cz + s * 1.9 * Math.sin(a + 0.3)], w2 = [cx + s * 1.4 * Math.cos(a - 0.4), y0 + 8.0, cz + s * 1.4 * Math.sin(a - 0.4)];
      M.tri(b, w1, w2, br, [cx, y0 + 9, cz + 0.01]); M.tri(b, w2, w1, br, [cx, y0 + 9, cz - 0.01]); }
    const s2 = [[0.6, 0.2], [-0.6, -0.3]]; for (const [p, q] of s2) M.caja(cx + p, cz + q, a, 0.12, 0.12, y0 + 6.2, y0 + 7.6, br);   /* la serpiente */ }
  return geoFin(M.out); }
function geoPlazaToros(P, drop){ let cx = 0, cz = 0; for (const [x, z] of P) { cx += x; cz += z; } cx /= P.length; cz /= P.length; let R = 0; for (const [x, z] of P) R += Math.hypot(x - cx, z - cz); R = Math.max(12, R / P.length);
  const O = obraLocal(0), n = 40, pt = (r, t, y) => [cx + r * Math.cos(t), y, cz + r * Math.sin(t)], arena = tono(0xd8b87a), rojo = tono(0x9e2a22), blanco = tono(0xf4f1ea), albero = tono(0xd9a441), piedra = tono(0xb0a898), osc = tono(0x3a3530), Rr = R * 0.62, H = 7.5;
  for (let i = 0; i < n; i++) { const t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2, ref = [cx, H / 2, cz];
    O.tri(pt(0, t0, 0.15), pt(Rr, t1, 0.15), pt(Rr, t0, 0.15), arena, [cx, -5, cz]);
    O.quad(pt(Rr, t0, 0), pt(Rr, t1, 0), pt(Rr, t1, 1.4), pt(Rr, t0, 1.4), rojo, [cx, 0.7, cz]);   /* barrera */
    O.quad(pt(Rr + 1.2, t0, 1.6), pt(Rr + 1.2, t1, 1.6), pt(R * 0.97, t1, H - 1), pt(R * 0.97, t0, H - 1), i % 2 ? piedra : tono(0xa69e8e), [cx, -5, cz]);   /* tendido */
    O.quad(pt(Rr, t0, 1.4), pt(Rr, t1, 1.4), pt(Rr + 1.2, t1, 1.6), pt(Rr + 1.2, t0, 1.6), tono(0x8a8478), [cx, -5, cz]);
    O.quad(pt(R, t1, -drop), pt(R, t0, -drop), pt(R, t0, H), pt(R, t1, H), blanco, ref);   /* muro exterior encalado */
    O.quad(pt(R + 0.02, t1, H - 1.4), pt(R + 0.02, t0, H - 1.4), pt(R + 0.02, t0, H - 0.6), pt(R + 0.02, t1, H - 0.6), albero, ref);
    O.quad(pt(R * 0.97, t0, H - 1), pt(R * 0.97, t1, H - 1), pt(R, t1, H), pt(R, t0, H), blanco, [cx, -5, cz]);
    if (i % 2 === 0) { const tm = (t0 + t1) / 2, w = 0.06; O.quad(pt(R + 0.03, tm + w, 0.6), pt(R + 0.03, tm - w, 0.6), pt(R + 0.03, tm - w, 3.4), pt(R + 0.03, tm + w, 3.4), osc, ref);   /* arcos */
      O.quad(pt(R + 0.03, tm + w, 3.4), pt(R + 0.03, tm - w, 3.4), pt(R + 0.03, tm - w * 0.5, 3.9), pt(R + 0.03, tm + w * 0.5, 3.9), osc, ref); } }
  // puerta grande con su frontón
  { const t = 0, A = pt(R + 0.05, t - 0.09, 0), B = pt(R + 0.05, t + 0.09, 0); O.quad([A[0], 0, A[2]], [B[0], 0, B[2]], [B[0], 4.6, B[2]], [A[0], 4.6, A[2]], osc, [cx, 2, cz]);
    O.caja(A[0] - 0.4, A[0] + 0.6, H, H + 2.2, Math.min(A[2], B[2]) - 0.6, Math.max(A[2], B[2]) + 0.6, blanco); }
  return geoFin(O.out); }
function geoCastilloMedinaceli(P, haciaPueblo){ let cx = 0, cz = 0; for (const [x, z] of P) { cx += x; cz += z; } cx /= P.length; cz /= P.length;
  let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); } const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), ca = Math.cos(ang), sa = Math.sin(ang);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [x, z] of P) { const u = (x - cx) * ca + (z - cz) * sa, v = -(x - cx) * sa + (z - cz) * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const O = obraLocal(ang), hu = Math.max(14, Math.min(30, (u1 - u0) / 2)), hv = Math.max(14, Math.min(30, (v1 - v0) / 2)), e = 2.2, H = 10, oc = (u1 + u0) / 2, ov = (v1 + v0) / 2;
  const muro = tono(0xf7efe2), muro2 = tono(0xe8dcc8), puerta = tono(0x4a3424);
  const pu = haciaPueblo ? haciaPueblo[0] * ca + haciaPueblo[1] * sa : 1, pv = haciaPueblo ? -haciaPueblo[0] * sa + haciaPueblo[1] * ca : 1, su = pu >= 0 ? 1 : -1, sv = pv >= 0 ? 1 : -1;   /* esquina que mira al pueblo */
  const U0 = oc - hu, U1 = oc + hu, V0 = ov - hv, V1 = ov + hv;
  O.caja(U0, U1, -1.5, H, V0, V0 + e, muro); O.caja(U0, U1, -1.5, H, V1 - e, V1, muro); O.caja(U0, U0 + e, -1.5, H, V0, V1, muro); O.caja(U1 - e, U1, -1.5, H, V0, V1, muro);
  O.caja(U0 + e, U1 - e, -1.5, 0.3, V0 + e, V1 - e, muro2);   /* patio */
  const ku = su > 0 ? U1 : U0, kv = sv > 0 ? V1 : V0, kw = 13, kd = 11;   /* torre del homenaje */
  O.caja(Math.min(ku, ku - su * kw), Math.max(ku, ku - su * kw), -1.5, 15, Math.min(kv, kv - sv * kd), Math.max(kv, kv - sv * kd), muro);
  const cil = (u, v, r, h) => { const n = 16; for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, A = [u + r * Math.cos(a0), v + r * Math.sin(a0)], B = [u + r * Math.cos(a1), v + r * Math.sin(a1)];
      O.quad([A[0], -1.5, A[1]], [B[0], -1.5, B[1]], [B[0], h, B[1]], [A[0], h, A[1]], muro, [u, h / 2, v]); O.tri([u, h, v], [A[0], h, A[1]], [B[0], h, B[1]], muro2, [u, h - 5, v]); } };
  for (const [cu, cv] of [[U0, V0], [U1, V0], [U0, V1], [U1, V1]]) { if (Math.sign(cu - oc) === su && Math.sign(cv - ov) === sv) continue; cil(cu, cv, 3.4, 11.5); }
  /* la puerta, en arco, en el lienzo largo que mira al pueblo, a un tercio desde la torre redonda */
  { const vf = sv > 0 ? V1 + 0.03 : V0 - 0.03, uc = oc - su * hu * 0.35, ar = curvaArco(uc - 1.0, uc + 1.0, 2.2, 1.0, 8);
    for (let k = 1; k < ar.length - 2; k++) { const [ua, ya] = ar[k], [ub, yb] = ar[k + 1]; O.tri([uc, 0, vf], [ua, ya, vf], [ub, yb, vf], puerta, [uc, 1.5, vf - sv]); }
    O.quad([uc - 1.0, 0, vf], [uc + 1.0, 0, vf], [uc + 1.0, 2.2, vf], [uc - 1.0, 2.2, vf], puerta, [uc, 1.1, vf - sv]); }
  const g = geoFin(O.out); g.translate(0, 0, 0); return g; }
function mallaIglesia(o){ const M = geoIglesiaGen(o), G = grupoSingular(M); G.userData.desc = M.desc; return G; }
const ACUEDUCTO = [[40.9444307,-4.1104147],[40.9454186,-4.111396],[40.9454647,-4.1114746],[40.9457961,-4.1120673],[40.9462723,-4.113529],[40.9464721,-4.1166551],[40.9479988,-4.1179118],[40.9485251,-4.1183079],[40.9488486,-4.1185871]];
const CASTILLO_MEDINACELI = { lat: 41.17443, lon: -2.43482, pueblo: [41.1716, -2.4335] };
function uvMundo(geo, ox, oz, tam){ ox %= tam; oz %= tam;   /* 24-dic: con la coordenada entera del mapa (100.000 m) la tarjeta perdía los decimales y las juntas salían a puntitos */ const P = geo.getAttribute('position'), Nn = geo.getAttribute('normal'), uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { if (Nn && Math.abs(Nn.getY(i)) < 0.3) { const nx = Nn.getX(i), nz = Nn.getZ(i), L = Math.hypot(nx, nz) || 1; uv[i * 2] = ((P.getX(i) + ox) * -nz + (P.getZ(i) + oz) * nx) / L / tam; uv[i * 2 + 1] = P.getY(i) / tam; continue; }   /* 24-dic P101: cara vertical (peldaños): la baldosa, de frente */ uv[i * 2] = (P.getX(i) + ox) / tam; uv[i * 2 + 1] = (P.getZ(i) + oz) / tam; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; }
function texGranito(){ if (texGranito.t) return texGranito.t; const N = 1024, M_ = 3.6, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');   /* v282 (Carlos: «en las plazas, baldosas de granito»). 24-dic: antes, 1,2 m que se repetían igual por toda la ciudad y con un moteado que hacía ruido; ahora 3,6 m con nueve hiladas de 40 cm, losas de 45 a 90 cm y cada una con su tono */
  let a = 23; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, px = N / M_, F = 9, fh = N / F;
  g.fillStyle = '#6f6c67'; g.fillRect(0, 0, N, N);
  for (let f = 0; f < F; f++) { const L = []; let s = 0; while (s < M_ - 0.9) { const w = 0.45 + R() * 0.45; L.push(w); s += w; } L.push(M_ - s); if (L[L.length - 1] < 0.4) { const u = L.pop(); L[L.length - 1] += u; } let x = R() * M_ * px; const y = Math.round(f * fh), y1 = Math.round((f + 1) * fh);
    for (const w of L) { const W = w * px, v = 150 + (R() - 0.5) * 18, t = (R() - 0.5) * 9; for (const o of [0, -N]) { const X = x + o; if (X > N || X + W < 0) continue; g.fillStyle = 'rgb(' + Math.round(v + t * 0.6) + ',' + Math.round(v) + ',' + Math.round(v - 3 - t * 0.6) + ')'; g.fillRect(X + 1.2, y + 1.2, W - 2.4, y1 - y - 2.4); g.fillStyle = 'rgba(255,252,244,0.10)'; g.fillRect(X + 1.2, y + 1.2, W - 2.4, 2); g.fillStyle = 'rgba(30,28,26,0.12)'; g.fillRect(X + 1.2, y1 - 4, W - 2.4, 2.5); } x += W; if (x >= N) x -= N; } }
  for (let k = 0; k < 110; k++) { const x = R() * N, y = R() * N, r = 30 + R() * 110, o = R() < 0.55; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox + r < 0 || x + ox - r > N || y + oy + r < 0 || y + oy - r > N) continue; const G = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); G.addColorStop(0, o ? 'rgba(58,54,48,.07)' : 'rgba(225,220,208,.07)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } }   /* manchas de uso */
  for (let k = 0; k < 60000; k++) { const t = R(); g.fillStyle = t < 0.5 ? 'rgba(48,46,44,.20)' : t < 0.93 ? 'rgba(238,235,228,.20)' : 'rgba(150,120,92,.22)'; const s = 1 + R() * 1.6; g.fillRect(R() * N, R() * N, s, s); }   /* grano, suave */
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; return (texGranito.t = t); }
function texBaldosa(){ if (texBaldosa.t) return texBaldosa.t; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), n = 3, L = 512 / n;   /* v282 (foto de Carlos): baldosa de cuatro tacos cuadrados biselados, gris verdoso; 3 × 3 baldosas de 20 cm por cuadro */
  let a = 11; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const gris = (v, al) => 'rgba(' + Math.round(v * 0.93) + ',' + Math.round(v) + ',' + Math.round(v * 0.97) + ',' + (al == null ? 1 : al) + ')';
  g.fillStyle = gris(150); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x0 = i * L, y0 = j * L, v0 = 128 + (R() - 0.5) * 14;
    g.fillStyle = gris(v0 + 22); g.fillRect(x0, y0, L, L); g.fillStyle = gris(v0 - 40); g.fillRect(x0, y0, L, 1.5); g.fillRect(x0, y0, 1.5, L);   /* borde de la baldosa */
    const m = L * 0.06, hueco = L * 0.07, q = (L - 2 * m - hueco) / 2, b = q * 0.09;
    for (const [u, w] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = x0 + m + u * (q + hueco), y = y0 + m + w * (q + hueco);
      g.fillStyle = gris(v0 + 38); g.beginPath(); g.moveTo(x, y); g.lineTo(x + q, y); g.lineTo(x + q - b, y + b); g.lineTo(x + b, y + b); g.lineTo(x + b, y + q - b); g.lineTo(x, y + q); g.closePath(); g.fill();   /* bisel con luz */
      g.fillStyle = gris(v0 - 34); g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + q, y + q); g.lineTo(x, y + q); g.lineTo(x + b, y + q - b); g.lineTo(x + q - b, y + q - b); g.lineTo(x + q - b, y + b); g.closePath(); g.fill();   /* bisel en sombra */
      g.fillStyle = gris(v0); g.fillRect(x + b, y + b, q - 2 * b, q - 2 * b); } }
  for (let k = 0; k < 26000; k++) { const v = 128 + (R() - 0.5) * 90; g.fillStyle = gris(v, 0.22); g.fillRect(R() * 512, R() * 512, 1 + R() * 1.6, 1 + R() * 1.6); }   /* grano del cemento */
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; return (texBaldosa.t = t); }
function uvPlanar(g, s){ s = s || 3; const P = g.getAttribute('position'), U = new Float32Array(P.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i + 2 < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); n.subVectors(b, a).cross(c.clone().sub(a)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) { const q = [a, b, c][k]; let u, v; if (ay >= ax && ay >= az) { u = q.x; v = q.z; } else if (ax >= az) { u = q.z; v = q.y; } else { u = q.x; v = q.y; } U[(i + k) * 2] = u / s; U[(i + k) * 2 + 1] = v / s; } }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g; }
function matArenisca(){ if (TEX_EDIF._arenisca) return TEX_EDIF._arenisca;   /* v354 (Carlos: «dale textura a Medinaceli»): arenisca dorada pareja, sillares de distinto largo, juntas finas y manchas de desgaste (arco y castillo de Medinaceli) */
  const t = texEdif('arenisca', 256, 256, (g, w, h) => { let a = 7121; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.fillStyle = '#b8996c'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) { let x = -R() * 50; while (x < w) { const bw = 44 + R() * 56, v = R() * 26 - 13, k = R(), c = k < 0.15 ? [204 + v, 176 + v, 128 + v] : k < 0.3 ? [230 + v, 210 + v, 168 + v] : [218 + v, 194 + v, 150 + v];
        g.fillStyle = 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; const xx = Math.max(0, x + 1), x1 = Math.min(w, x + bw - 1); g.fillRect(xx, r * 32 + 1, x1 - xx, 30); if (x + bw > w) g.fillRect(0, r * 32 + 1, x + bw - w - 1, 30);
        g.fillStyle = 'rgba(255,250,235,0.12)'; g.fillRect(xx, r * 32 + 1, x1 - xx, 3); g.fillStyle = 'rgba(80,60,30,0.10)'; g.fillRect(xx, r * 32 + 27, x1 - xx, 4); x += bw; } }
    for (let k = 0; k < 6000; k++) { const v = R() < 0.5 ? 60 : 250; g.fillStyle = 'rgba(' + v + ',' + (v - 10) + ',' + (v - 30) + ',' + (R() * 0.12) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(' + (R() < 0.6 ? '120,96,60' : '240,225,190') + ',' + (0.05 + R() * 0.08) + ')'; g.beginPath(); g.arc(R() * w, R() * h, 6 + R() * 18, 0, 6.283); g.fill(); } });
  return TEX_EDIF._arenisca = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
const ACU_AZOGUEJO = 6;
function geoCaja(cx, cz, w, d, h0, h1, ang, col, out){ const c = Math.cos(ang), s = Math.sin(ang), Q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [cx + x * c - z * s, cz + x * s + z * c]);
  geoPrisma(Q, h0, h1, col, out); out.P.push(Q[0][0], h1, Q[0][1], Q[2][0], h1, Q[2][1], Q[1][0], h1, Q[1][1], Q[0][0], h1, Q[0][1], Q[3][0], h1, Q[3][1], Q[2][0], h1, Q[2][1]); for (let k = 0; k < 6; k++) { out.N.push(0, 1, 0); out.C.push(...col); } }
function geoCilindro(cx, cz, r, h0, h1, col, out, n){ n = n || 16; const Q = []; for (let i = 0; i < n; i++) Q.push([cx + r * Math.cos(-i * 2 * Math.PI / n), cz + r * Math.sin(-i * 2 * Math.PI / n)]); geoPrisma(Q, h0, h1, col, out);
  for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n]; out.P.push(cx, h1, cz, b[0], h1, b[1], a[0], h1, a[1]); for (let k = 0; k < 3; k++) { out.N.push(0, 1, 0); out.C.push(...col); } } }
function geoFin(out){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(out.C, 3)); return g; }
function obraLocal(ang){ const out = { P: [], N: [], C: [] }, ca = Math.cos(ang), sa = Math.sin(ang), W = (u, y, v) => [u * ca - v * sa, y, u * sa + v * ca];
  const tri = (a, b, c, col, ref) => { const A = W(...a), B = W(...b), Cc = W(...c); let nx = (B[1] - A[1]) * (Cc[2] - A[2]) - (B[2] - A[2]) * (Cc[1] - A[1]), ny = (B[2] - A[2]) * (Cc[0] - A[0]) - (B[0] - A[0]) * (Cc[2] - A[2]), nz = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]);
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; let P1 = B, P2 = Cc;
    if (ref) { const R2 = W(...ref), mx = (A[0] + B[0] + Cc[0]) / 3 - R2[0], my = (A[1] + B[1] + Cc[1]) / 3 - R2[1], mz = (A[2] + B[2] + Cc[2]) / 3 - R2[2]; if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; P1 = Cc; P2 = B; } }
    out.P.push(...A, ...P1, ...P2); for (let k = 0; k < 3; k++) { out.N.push(nx, ny, nz); out.C.push(...col); } };
  const quad = (a, b, c, d, col, ref) => { tri(a, b, c, col, ref); tri(a, c, d, col, ref); };
  const caja = (u0, u1, y0, y1, v0, v1, col) => { const r = [(u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2], P = (i, j, k) => [i ? u1 : u0, j ? y1 : y0, k ? v1 : v0];
    quad(P(0,0,0), P(1,0,0), P(1,1,0), P(0,1,0), col, r); quad(P(0,0,1), P(1,0,1), P(1,1,1), P(0,1,1), col, r); quad(P(0,0,0), P(0,0,1), P(0,1,1), P(0,1,0), col, r);
    quad(P(1,0,0), P(1,0,1), P(1,1,1), P(1,1,0), col, r); quad(P(0,1,0), P(1,1,0), P(1,1,1), P(0,1,1), col, r); };
  /* cara vertical en v = vf con huecos (arcos): contorno y huecos en (u, y) */
  const cara = (vf, contorno, huecos, col, haciaFuera) => { const tr = THREE.ShapeUtils.triangulateShape(contorno.map(([u, y]) => new THREE.Vector2(u, y)), huecos.map(h => h.map(([u, y]) => new THREE.Vector2(u, y))));
    const pts = contorno.concat(...huecos), ref = [0, 0, vf - haciaFuera]; for (const [a, b, c] of tr) tri([pts[a][0], pts[a][1], vf], [pts[b][0], pts[b][1], vf], [pts[c][0], pts[c][1], vf], col, ref); };
  return { out, tri, quad, caja, cara, W }; }
function curvaArco(u0, u1, yArr, flecha, n){ const c = (u0 + u1) / 2, r0 = (u1 - u0) / 2, pts = [[u0, 0], [u0, yArr]];
  if (flecha >= r0 - 0.01) { for (let k = 1; k < n; k++) { const a = Math.PI - k * Math.PI / n; pts.push([c + r0 * Math.cos(a), yArr + r0 * Math.sin(a)]); } }
  else { const R = (r0 * r0 + flecha * flecha) / (2 * flecha), yc = yArr + flecha - R, a0 = Math.asin(r0 / R); for (let k = 1; k < n; k++) { const a = -a0 + 2 * a0 * k / n; pts.push([c - R * Math.sin(-a), yc + R * Math.cos(a)]); } }
  pts.push([u1, yArr], [u1, 0]); return pts; }
const lineas = [];
function geoPrisma(P, h0, h1, col, out){ const n = P.length;   /* paredes de un polígono cerrado; la normal siempre hacia fuera del centro */
  const gx = P.reduce((s, p) => s + p[0], 0) / n, gz = P.reduce((s, p) => s + p[1], 0) / n;
  for (let i = 0; i < n; i++) { let a = P[i], b = P[(i + 1) % n]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; let nx = dz / L, nz = -dx / L;
    if (nx * ((a[0] + b[0]) / 2 - gx) + nz * ((a[1] + b[1]) / 2 - gz) < 0) { nx = -nx; nz = -nz; const t = a; a = b; b = t; }
    out.P.push(a[0], h0, a[1], b[0], h1, b[1], b[0], h0, b[1], a[0], h0, a[1], a[0], h1, a[1], b[0], h1, b[1]); for (let k = 0; k < 6; k++) { out.N.push(nx, 0, nz); out.C.push(...col); } } }
function verticeHacia(P, x, z){ let mj = 0, md = Infinity; P.forEach(([px, pz], j) => { const d = Math.hypot(px - x, pz - z); if (d < md) { md = d; mj = j; } }); return P[mj]; }
async function gz(txt){ const s = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')); return new Uint8Array(await new Response(s).arrayBuffer()); }
function geoIglesiaGen(o){
  const rnd = azarEdif((o.seed >>> 0) || 1), C = h => new THREE.Color(h), O = obraEdif(), MP = matsPueblo();
  const mats = Object.assign({}, MP, { sillar: matSillar(), teja: MP.tejaV, toledano: matToledano() });
  const ermita = o.tipo === 1, d = o.drop || 0.5, L = o.L, W = o.W, B0 = C(0xffffff), hueco = C(0x231e1a), bronce = C(0x6b5a3a), canto = C(0xe4ddd0);
  // fábrica: mampostería, sillería dorada, revoco ocre con esquinas de sillar, o granito gris
  const pTol = o.lat == null ? 0.18 : o.lat < 40.75 ? 0.5 : o.lat < 41.0 ? 0.15 : 0.04, rf0 = rnd(), rf = rf0 < pTol ? 0 : 0.18 + (rf0 - pTol) / (1 - pTol) * 0.82, F = rf0 < pTol ? { k: 'toledano', col: C([0xffffff, 0xf4ece4][Math.floor(rnd() * 2)]), su: 4, toledano: true } : rf < 0.45 ? { k: 'mampuesto', col: C([0xffffff, 0xf2e8d8, 0xe6ddd0][Math.floor(rnd() * 3)]), su: 2.5 } : rf < 0.67 ? { k: 'sillar', col: C([0xe2ded8, 0xd8d6d2, 0xeae2d4][Math.floor(rnd() * 3)]), su: 2.4 }
    : rf < 0.87 ? { k: 'revoco', col: C([0xe8c9a0, 0xeedcbc, 0xe2c79c, 0xf1e4cc][Math.floor(rnd() * 4)]), su: 1.5, esquinas: true } : { k: 'piedra', col: C([0xd9d6d0, 0xcfcbc2][Math.floor(rnd() * 2)]), su: 2.2 };
  const teja = C([0xffffff, 0xeee0d4, 0xe0d2c4][Math.floor(rnd() * 3)]);
  /* (fotos de Carlos: torre en la cabecera junto al ábside con campanario de ladrillo y pórtico de madera; torre en la fachada, arco de ladrillo y canecillos de madera) */
  /* (fotos de Carlos de Segovia: galería porticada de arcos sobre columnas pareadas; torre alta de sillería con pisos de ventanas geminadas y tejado bajo de pizarra) */
  const norte = o.lat == null || o.lat > 40.85, piedraNoble = F.k === 'sillar' || F.k === 'piedra', galeria = !F.toledano && rnd() < (piedraNoble ? (norte ? 0.65 : 0.35) : 0.3), torreSeg = piedraNoble && !F.toledano && rnd() < 0.55;
  const ladrilloT = F.toledano || (!torreSeg && rnd() < 0.4), porticoMadera = rnd() < 0.5, canecillos = rnd() < 0.45, arcoLadrillo = rnd() < 0.3, colLad = C(0xffffff), madera = C(0x5b3a22);
  const conTorre = !ermita && rnd() < (F.toledano ? 0.85 : 0.5), conEsp = !conTorre && (!ermita || rnd() < 0.85), conAbside = rnd() < (ermita ? 0.4 : 0.75), conPortico = W > 7 && rnd() < (ermita ? 0.25 : piedraNoble ? 0.6 : 0.4);
  const Wn = conPortico ? W * 0.74 : W * 0.92, Hn = ermita ? Math.min(6, 3.6 + Wn * 0.18) : Math.max(6, Math.min(10.5, Wn * 0.72)), zn = conPortico ? -(W - Wn) / 2 : 0, z0 = zn - Wn / 2, z1 = zn + Wn / 2;
  const torreCab = conTorre && rnd() < 0.35, s = conTorre ? Math.max(4, Math.min(7.5, Wn * 0.6)) : 0, rA = conAbside ? Math.min(Wn * 0.38, 5) : 0;
  const xa = -L / 2 + (conTorre && !torreCab ? s * 0.55 : 0), xb = L / 2 - (conAbside ? rA : ermita ? 0 : Math.min(3.5, L * 0.12)), hT = Wn * (ermita ? 0.42 : 0.36), yR = Hn + hT;
  // plano vertical: eje 'z' = cara a z constante (u a lo largo de x); eje 'x' = cara a x constante (u a lo largo de z)
  const P3 = (eje, c, u, y) => eje === 'z' ? [u, y, c] : [c, y, u];
  const rect = (k, eje, c, u0, u1, y0, y1, col, su = 1, sv = 1) => O.quad(k, P3(eje, c, u0, y0), P3(eje, c, u1, y0), P3(eje, c, u1, y1), P3(eje, c, u0, y1), col, su, sv);
  const arco = (eje, c, uc, y0, w, h, dov, kD = 'sillar', cD = null) => { const r = w / 2, hj = y0 + h - r, n = 8; rect('liso', eje, c, uc - r, uc + r, y0, hj, hueco);
    for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n; O.tri('liso', P3(eje, c, uc, hj), P3(eje, c, uc + r * Math.cos(a), hj + r * Math.sin(a)), P3(eje, c, uc + r * Math.cos(b), hj + r * Math.sin(b)), hueco);
      if (dov) { const R = r + dov; O.quad(kD, P3(eje, c, uc + r * Math.cos(a), hj + r * Math.sin(a)), P3(eje, c, uc + r * Math.cos(b), hj + r * Math.sin(b)), P3(eje, c, uc + R * Math.cos(b), hj + R * Math.sin(b)), P3(eje, c, uc + R * Math.cos(a), hj + R * Math.sin(a)), cD || canto, kD === 'ladrillo' ? 0.6 : 1, kD === 'ladrillo' ? 0.6 : 1); } } };
  const cruz = (x, y, z, sz) => { const k = C(0x3a332c); O.caja('liso', x - 0.06 * sz, y, z - 0.06 * sz, x + 0.06 * sz, y + 1.5 * sz, z + 0.06 * sz, k); O.caja('liso', x - 0.06 * sz, y + 0.9 * sz, z - 0.45 * sz, x + 0.06 * sz, y + 1.05 * sz, z + 0.45 * sz, k); };
  const campana = (x, y, z) => { O.caja('liso', x - 0.32, y - 0.75, z - 0.32, x + 0.32, y, z + 0.32, bronce); O.caja('liso', x - 0.04, y, z - 0.04, x + 0.04, y + 0.35, z + 0.04, C(0x3a3328)); };
  // nave: muros, cornisa, tejado de teja vieja a dos aguas y hastiales
  O.caja(F.k, xa, -d, z0, xb, Hn, z1, F.col, F.su, F.su, true);
  O.caja('sillar', xa - 0.12, Hn - 0.3, z0 - 0.12, xb + 0.12, Hn, z1 + 0.12, canto, 1.5, 1.5, true);
  const v = 0.4; O.quad('teja', [xa - 0.3, Hn - 0.12, z1 + v], [xb + 0.3, Hn - 0.12, z1 + v], [xb + 0.3, yR, zn], [xa - 0.3, yR, zn], teja, 1, 1);
  O.quad('teja', [xb + 0.3, Hn - 0.12, z0 - v], [xa - 0.3, Hn - 0.12, z0 - v], [xa - 0.3, yR, zn], [xb + 0.3, yR, zn], teja, 1, 1);
  for (const x of [xa, xb]) O.tri(F.k, [x, Hn, z0], [x, Hn, z1], [x, yR, zn], F.col, F.su);
  O.caja('teja', xa - 0.3, yR - 0.06, zn - 0.13, xb + 0.3, yR + 0.1, zn + 0.13, teja.clone().multiplyScalar(0.85));
  if (F.esquinas) for (const [x, z] of [[xa, z0], [xa, z1], [xb, z0], [xb, z1]]) for (let y = -0.2, k = 0; y < Hn - 0.3; y += 0.5, k++) { const a = k % 2 ? 0.6 : 0.38; O.caja('sillar', x - (x === xa ? 0.04 : a), y, z - (z === z0 ? 0.04 : a), x + (x === xa ? a : 0.04), y + 0.48, z + (z === z0 ? a : 0.04), canto, 1, 1); }
  if (canecillos) for (let x = xa + 0.3; x < xb - 0.2; x += 0.65) for (const zz of [z0, z1]) { const sg = zz === z1 ? 1 : -1; O.caja('liso', x - 0.06, Hn - 0.32, Math.min(zz, zz + sg * 0.45), x + 0.06, Hn - 0.14, Math.max(zz, zz + sg * 0.45), madera); }
  // contrafuertes en los muros largos de las iglesias grandes
  if (!ermita && xb - xa > 14) for (let x = xa + (xb - xa) / 3; x < xb - 2; x += (xb - xa) / 3) for (const zz of [z0, z1]) { const sg = zz === z1 ? 1 : -1; O.caja(F.k === 'revoco' ? 'sillar' : F.k, x - 0.5, -d, Math.min(zz, zz + sg * 1.1), x + 0.5, Hn * 0.75, Math.max(zz, zz + sg * 1.1), F.k === 'revoco' ? canto : F.col, 1.5, 1.5); }
  // saeteras en los dos costados, y puerta de arco con dovelas al sur
  for (let x = xa + 3; x < xb - 2; x += 4.4) for (const zz of [z0, z1]) rect('liso', 'z', zz + (zz === z1 ? 0.04 : -0.04), x - 0.2, x + 0.2, Hn * 0.55, Hn * 0.55 + 1.3, hueco);
  const xp = xa + (xb - xa) * (ermita ? 0.5 : 0.42); arco('z', z1 + 0.05, xp, 0, ermita ? 1.4 : 1.9, ermita ? 2.6 : 3.3, arcoLadrillo ? 0.3 : 0.45, arcoLadrillo ? 'ladrillo' : 'sillar', arcoLadrillo ? colLad : null);
  O.caja('sillar', xp - 1.4, -0.3, z1, xp + 1.4, 0.15, z1 + 0.9, canto, 1, 1);   /* escalón */
  if (F.toledano) { const gr = C(0xc9c7c2), hp = 4.4; for (const sg of [-1, 1]) { O.caja('sillar', xp + sg * 1.35 - 0.25, 0, z1, xp + sg * 1.35 + 0.25, hp, z1 + 0.3, gr, 1, 1); O.caja('sillar', xp + sg * 1.6 - 0.2, hp + 0.4, z1 + 0.05, xp + sg * 1.6 + 0.2, hp + 0.8, z1 + 0.35, gr, 1, 1); O.caja('sillar', xp + sg * 1.6 - 0.14, hp + 0.8, z1 + 0.09, xp + sg * 1.6 + 0.14, hp + 1.1, z1 + 0.31, gr, 1, 1); }
    O.caja('sillar', xp - 1.75, hp, z1, xp + 1.75, hp + 0.4, z1 + 0.4, gr, 1, 1); O.caja('sillar', xa - 0.02, -d, z0 - 0.02, xb + 0.02, 0.8, z1 + 0.02, gr, 1.5, 1.5, true); }   /* zócalo de granito */
  // cabecera: ábside semicircular (con cornisa y saeteras) o presbiterio recto más bajo
  if (conAbside) { const n = 12, h = Hn * 0.82, kA = F.k === 'revoco' ? 'sillar' : F.k, cA = F.k === 'revoco' ? canto : F.col;
    for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + Math.PI * i / n, a1 = -Math.PI / 2 + Math.PI * (i + 1) / n, p0 = [xb + Math.cos(a0) * rA, zn + Math.sin(a0) * rA], p1 = [xb + Math.cos(a1) * rA, zn + Math.sin(a1) * rA];
      O.quad(kA, [p0[0], -d, p0[1]], [p1[0], -d, p1[1]], [p1[0], h, p1[1]], [p0[0], h, p0[1]], cA, F.su, F.su);
      const e = rA + 0.4; O.tri('teja', [xb + Math.cos(a0) * e, h - 0.1, zn + Math.sin(a0) * e], [xb + Math.cos(a1) * e, h - 0.1, zn + Math.sin(a1) * e], [xb, h + rA * 0.5, zn], teja, 1);
      O.quad('sillar', [p0[0], h - 0.3, p0[1]], [p1[0], h - 0.3, p1[1]], [xb + Math.cos(a1) * (rA + 0.25), h - 0.1, zn + Math.sin(a1) * (rA + 0.25)], [xb + Math.cos(a0) * (rA + 0.25), h - 0.1, zn + Math.sin(a0) * (rA + 0.25)], canto, 1, 1);
      if (i % 4 === 2) { const am = (a0 + a1) / 2, ux = Math.cos(am), uz = Math.sin(am), tx = -uz, tz = ux, cx = xb + ux * (rA + 0.03), cz = zn + uz * (rA + 0.03);
        O.quad('liso', [cx - tx * 0.2, h * 0.45, cz - tz * 0.2], [cx + tx * 0.2, h * 0.45, cz + tz * 0.2], [cx + tx * 0.2, h * 0.45 + 1.4, cz + tz * 0.2], [cx - tx * 0.2, h * 0.45 + 1.4, cz - tz * 0.2], hueco); } } }
  else if (!ermita) { const w2 = Wn * 0.72, h2 = Hn * 0.85, x2 = L / 2, hh = w2 * 0.38; O.caja(F.k, xb, -d, zn - w2 / 2, x2, h2, zn + w2 / 2, F.col, F.su, F.su, true);
    O.quad('teja', [xb, h2 - 0.1, zn + w2 / 2 + 0.3], [x2 + 0.3, h2 - 0.1, zn + w2 / 2 + 0.3], [x2 + 0.3, h2 + hh, zn], [xb, h2 + hh, zn], teja, 1, 1); O.quad('teja', [x2 + 0.3, h2 - 0.1, zn - w2 / 2 - 0.3], [xb, h2 - 0.1, zn - w2 / 2 - 0.3], [xb, h2 + hh, zn], [x2 + 0.3, h2 + hh, zn], teja, 1, 1);
    O.tri(F.k, [x2, h2, zn - w2 / 2], [x2, h2, zn + w2 / 2], [x2, h2 + hh, zn], F.col, F.su); rect('liso', 'x', x2 + 0.04, zn - 0.2, zn + 0.2, h2 * 0.5, h2 * 0.5 + 1.2, hueco); }
  // pórtico al sur: pretil, columnas pareadas con capitel y tejadillo a un agua
  if (conPortico) { const zp = W / 2, x0 = xa + (xb - xa) * 0.1, x1 = xb - (xb - xa) * 0.06, hc = 3.0, nC = Math.max(3, Math.round((x1 - x0) / 2.4));
    if (galeria) {   /* arquería románica: podio, columnas pareadas con capitel, arcos de medio punto con su rosca y enjuta corrida hasta el alero */
      const nb = Math.max(3, Math.round((x1 - x0) / 2.5)), bw = (x1 - x0) / nb, r = bw / 2 - 0.22, yP = 0.9, yI = yP + 2.1, yE = yI + r + 0.55, kG = F.k === 'revoco' ? 'sillar' : F.k, cG = F.k === 'revoco' ? canto : F.col;
      O.caja(kG, x0, -d, zp - 0.55, x1, yP, zp, cG, 1.5, 1.5); O.caja(kG, x0, yI, zp - 0.5, x1, yE, zp, cG, 1.5, 1.5);
      for (let i = 0; i <= nb; i++) { const x = x0 + i * bw; for (const dx of (i === 0 || i === nb ? [0] : [-0.13, 0.13])) O.caja('sillar', x + dx - 0.08, yP, zp - 0.4, x + dx + 0.08, yI - 0.25, zp - 0.15, canto, 1, 1); O.caja('sillar', x - 0.3, yI - 0.25, zp - 0.45, x + 0.3, yI, zp - 0.1, canto, 1, 1); }
      for (let i = 0; i < nb; i++) arco('z', zp + 0.02, x0 + (i + 0.5) * bw, yI, 2 * r, r, 0.22);
      O.caja('sillar', x0 - 0.1, yE - 0.18, zp - 0.55, x1 + 0.1, yE, zp + 0.12, canto, 1.5, 1.5);   /* cornisa */
      O.quad('teja', [x0 - 0.3, Math.min(Hn - 0.3, yE + 1.4), z1], [x1 + 0.3, Math.min(Hn - 0.3, yE + 1.4), z1], [x1 + 0.3, yE, zp + 0.45], [x0 - 0.3, yE, zp + 0.45], teja, 1, 1);
      O.caja(F.k, x0 - 0.1, -d, z1, x0 + 0.45, yE, zp, F.col, F.su, F.su); O.caja(F.k, x1 - 0.45, -d, z1, x1 + 0.1, yE, zp, F.col, F.su, F.su);
      O.quad('piedra', [x0, 0.92, zp], [x1, 0.92, zp], [x1, 0.92, z1], [x0, 0.92, z1], C(0xbdb3a2), 2, 2); }
    else {
    O.caja(F.k === 'revoco' ? 'sillar' : F.k, x0, -d, zp - 0.5, x1, 0.75, zp, F.k === 'revoco' ? canto : F.col, 1.5, 1.5);
    for (let i = 0; i <= nC; i++) { const x = x0 + (x1 - x0) * i / nC; if (porticoMadera) { O.caja('liso', x - 0.11, 0.75, zp - 0.36, x + 0.11, hc, zp - 0.14, madera); O.caja('liso', x - 0.35, hc - 0.22, zp - 0.4, x + 0.35, hc, zp - 0.1, madera); }
      else { O.caja('sillar', x - 0.18, 0.75, zp - 0.4, x + 0.18, hc - 0.35, zp - 0.1, canto, 1, 1); O.caja('sillar', x - 0.3, hc - 0.35, zp - 0.5, x + 0.3, hc, zp, canto, 1, 1); } }
    if (porticoMadera) O.caja('liso', x0, hc, zp - 0.45, x1, hc + 0.3, zp - 0.05, madera); else O.caja('sillar', x0, hc, zp - 0.55, x1, hc + 0.4, zp, canto, 1.5, 1.5); O.caja(F.k, x0 - 0.1, -d, z1, x0 + 0.45, hc, zp, F.col, F.su, F.su);
    O.quad('teja', [x0 - 0.3, Math.min(Hn - 0.3, hc + 1.5), z1], [x1 + 0.3, Math.min(Hn - 0.3, hc + 1.5), z1], [x1 + 0.3, hc + 0.35, zp + 0.45], [x0 - 0.3, hc + 0.35, zp + 0.45], teja, 1, 1);
    O.quad('piedra', [x0, 0.02, zp], [x1, 0.02, zp], [x1, 0.02, z1], [x0, 0.02, z1], C(0xbdb3a2), 2, 2); } }
  // a los pies: torre con campanario o espadaña; óculo en la fachada de los pies
  const ojo = (x, y, z, r) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = (i + 1) / 10 * 6.283; O.tri('liso', [x, y, z], [x, y + r * Math.sin(a), z + r * Math.cos(a)], [x, y + r * Math.sin(b), z + r * Math.cos(b)], hueco); } };
  if (conTorre) { const lado = rnd() < 0.5 ? 0 : (rnd() < 0.5 ? -1 : 1), cx = torreCab ? xb - s / 2 : -L / 2 + s / 2, cz = torreCab ? zn : zn + lado * (Wn / 2 - s / 2), Ht = Math.max(yR + 4, Hn * 1.7 + rnd() * 5), a = s / 2, kT = F.k, cT = F.col;
    O.caja(kT, cx - a, -d, cz - a, cx + a, Ht, cz + a, cT, F.su, F.su, true);
    if (torreSeg) for (let lv = 1; lv <= 2; lv++) { const yb = Ht - 3.7 - lv * 3.5; O.caja('sillar', cx - a - 0.12, yb - 0.5, cz - a - 0.12, cx + a + 0.12, yb - 0.25, cz + a + 0.12, canto, 1.5, 1.5, true);   /* pisos de ventanas geminadas */
      for (const t of [-a * 0.42, a * 0.42]) { arco('z', cz + a + 0.04, cx + t, yb, a * 0.55, 2.4, 0.18); arco('z', cz - a - 0.04, cx + t, yb, a * 0.55, 2.4, 0.18); arco('x', cx - a - 0.04, cz + t, yb, a * 0.55, 2.4, 0.18); arco('x', cx + a + 0.04, cz + t, yb, a * 0.55, 2.4, 0.18); } }
    if (F.esquinas) for (const [x, z] of [[cx - a, cz - a], [cx + a, cz - a], [cx - a, cz + a], [cx + a, cz + a]]) O.caja('sillar', x - 0.3, -0.2, z - 0.3, x + 0.3, Ht, z + 0.3, canto, 1, 1);
    if (F.toledano) { O.caja('ladrillo', cx - a - 0.04, 3, cz - a - 0.04, cx + a + 0.04, Ht - 4.3, cz + a + 0.04, colLad, 1, 1, true); for (const yy of [Ht * 0.45, Ht * 0.7]) O.caja('ladrillo', cx - a - 0.18, yy, cz - a - 0.18, cx + a + 0.18, yy + 0.35, cz + a + 0.18, C(0xf0e0d0), 1, 1, true);   /* cornisas de ladrillo */
      for (const [eje, c, u] of [['z', cz + a + 0.2, cx], ['x', cx - a - 0.2, cz]]) { const y = Ht - 5.2, r = 0.55; for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283, w2 = (i + 1) / 10 * 6.283; O.tri('liso', P3(eje, c, u, y), P3(eje, c, u + r * Math.cos(q), y + r * Math.sin(q)), P3(eje, c, u + r * Math.cos(w2), y + r * Math.sin(w2)), C(0xf4f2ec)); } } }   /* reloj */
    if (ladrilloT) O.caja('ladrillo', cx - a - 0.05, Ht - 4.3, cz - a - 0.05, cx + a + 0.05, Ht, cz + a + 0.05, colLad, 1, 1, true);   /* cuerpo de campanas de ladrillo (mudéjar) */
    O.caja('sillar', cx - a - 0.15, Ht - 4.3, cz - a - 0.15, cx + a + 0.15, Ht - 4.0, cz + a + 0.15, canto, 1.5, 1.5, true); O.caja('sillar', cx - a - 0.2, Ht - 0.35, cz - a - 0.2, cx + a + 0.2, Ht, cz + a + 0.2, canto, 1.5, 1.5, true);
    const nv = s > 5.5 ? 2 : 1, wv = s / nv * 0.42;
    for (let k = 0; k < nv; k++) { const t = (k + 0.5) / nv * s - a;
      const kD = ladrilloT ? 'ladrillo' : 'sillar', cD = ladrilloT ? C(0xf0e0d0) : null, o4 = ladrilloT ? 0.1 : 0.04; arco('z', cz + a + o4, cx + t, Ht - 3.7, wv, 2.7, 0.2, kD, cD); arco('z', cz - a - o4, cx + t, Ht - 3.7, wv, 2.7, 0.2, kD, cD); arco('x', cx - a - o4, cz + t, Ht - 3.7, wv, 2.7, 0.2, kD, cD); arco('x', cx + a + o4, cz + t, Ht - 3.7, wv, 2.7, 0.2, kD, cD);
      campana(cx + t, Ht - 1.6, cz); }
    if (torreSeg) { const ap = [cx, Ht + s * 0.32, cz], e = 0.35, Q = [[cx - a - e, Ht, cz - a - e], [cx + a + e, Ht, cz - a - e], [cx + a + e, Ht, cz + a + e], [cx - a - e, Ht, cz + a + e]], pz = C(0x8a8e93);   /* tejado bajo de pizarra con veleta */
      for (let i = 0; i < 4; i++) O.tri('liso', Q[i], Q[(i + 1) % 4], ap, pz); cruz(cx, ap[1], cz, 0.9); }
    else if (F.toledano) { const pz = C(0x3e444b), b2 = a * 0.45, hl = 2.2;   /* chapitel de pizarra con linterna, al modo herreriano */
      { const ap = [cx, Ht + 1.3, cz], e = 0.3, Q = [[cx - a - e, Ht, cz - a - e], [cx + a + e, Ht, cz - a - e], [cx + a + e, Ht, cz + a + e], [cx - a - e, Ht, cz + a + e]]; for (let i = 0; i < 4; i++) O.tri('liso', Q[i], Q[(i + 1) % 4], ap, pz); }
      O.caja('liso', cx - b2, Ht + 0.9, cz - b2, cx + b2, Ht + 0.9 + hl, cz + b2, pz); for (const [eje, c] of [['z', cz + b2 + 0.02], ['z', cz - b2 - 0.02], ['x', cx - b2 - 0.02], ['x', cx + b2 + 0.02]]) arco(eje, c, eje === 'z' ? cx : cz, Ht + 1.1, b2 * 1.1, hl * 0.75, 0);
      const ap2 = [cx, Ht + 0.9 + hl + 2.4, cz], Q2 = [[cx - b2 - 0.15, Ht + 0.9 + hl, cz - b2 - 0.15], [cx + b2 + 0.15, Ht + 0.9 + hl, cz - b2 - 0.15], [cx + b2 + 0.15, Ht + 0.9 + hl, cz + b2 + 0.15], [cx - b2 - 0.15, Ht + 0.9 + hl, cz + b2 + 0.15]]; for (let i = 0; i < 4; i++) O.tri('liso', Q2[i], Q2[(i + 1) % 4], ap2, pz);
      O.caja('liso', cx - 0.2, ap2[1] - 0.1, cz - 0.2, cx + 0.2, ap2[1] + 0.3, cz + 0.2, C(0x5a5f66)); cruz(cx, ap2[1] + 0.3, cz, 0.8); }
    else if (rnd() < 0.65) { const ap = [cx, Ht + s * 0.55, cz], e = 0.35, Q = [[cx - a - e, Ht, cz - a - e], [cx + a + e, Ht, cz - a - e], [cx + a + e, Ht, cz + a + e], [cx - a - e, Ht, cz + a + e]];   /* chapitel de teja a cuatro aguas */
      for (let i = 0; i < 4; i++) O.tri('teja', Q[i], Q[(i + 1) % 4], ap, teja, 1); cruz(cx, ap[1], cz, 1.1); }
    else { for (let i = 0; i < 4; i++) for (const [x, z] of [[cx - a + 0.3 + i * (s - 0.6) / 3, cz - a], [cx - a + 0.3 + i * (s - 0.6) / 3, cz + a], [cx - a, cz - a + 0.3 + i * (s - 0.6) / 3], [cx + a, cz - a + 0.3 + i * (s - 0.6) / 3]]) O.caja('sillar', x - 0.25, Ht, z - 0.25, x + 0.25, Ht + 0.9, z + 0.25, canto, 1, 1);   /* almenas o pináculos */
      O.quad('liso', [cx - a, Ht + 0.02, cz + a], [cx + a, Ht + 0.02, cz + a], [cx + a, Ht + 0.02, cz - a], [cx - a, Ht + 0.02, cz - a], C(0x8f857a)); cruz(cx, Ht, cz, 0.9); }
    if (!ermita && (lado !== 0 || torreCab || F.toledano)) ojo(xa - 0.04, F.toledano ? yR - hT * 0.45 : Hn * 0.72, zn, 0.7); if (torreCab) cruz(xa, yR, zn, 0.6); }
  else if (conEsp) { const nb = ermita ? 1 : (rnd() < 0.75 ? 2 : 3), wE = nb === 1 ? 2.4 : nb === 2 ? Math.min(Wn * 0.55, 5) : Math.min(Wn * 0.7, 7), e = 1.0, x0 = xa - 0.15, yA = yR + 0.3, yC = yA + (ermita ? 2.6 : 3.2), yF = yC + (ermita ? 1.0 : 1.4);
    O.caja(F.k, x0, Hn - 0.5, zn - wE / 2, x0 + e, yC, zn + wE / 2, F.col, F.su, F.su);
    O.caja('sillar', x0 - 0.12, yA - 0.2, zn - wE / 2 - 0.12, x0 + e + 0.12, yA, zn + wE / 2 + 0.12, canto, 1, 1); O.caja('sillar', x0 - 0.15, yC, zn - wE / 2 - 0.15, x0 + e + 0.15, yC + 0.22, zn + wE / 2 + 0.15, canto, 1, 1);
    for (let k = 0; k < nb; k++) { const u = zn - wE / 2 + (k + 0.5) * wE / nb, w = Math.min(1.1, wE / nb * 0.55); arco('x', x0 - 0.03, u, yA + 0.3, w, (ermita ? 1.6 : 2.1), 0.15); arco('x', x0 + e + 0.03, u, yA + 0.3, w, (ermita ? 1.6 : 2.1), 0.15); campana(x0 + e / 2, yA + 0.3 + (ermita ? 1.6 : 2.1) - 0.45, u); }
    O.tri(F.k, [x0, yC + 0.22, zn + wE / 2], [x0, yC + 0.22, zn - wE / 2], [x0, yF, zn], F.col, F.su); O.tri(F.k, [x0 + e, yC + 0.22, zn - wE / 2], [x0 + e, yC + 0.22, zn + wE / 2], [x0 + e, yF, zn], F.col, F.su);
    for (const sg of [-1, 1]) O.quad('sillar', [x0 - 0.1, yC + 0.22, zn + sg * (wE / 2 + 0.15)], [x0 + e + 0.1, yC + 0.22, zn + sg * (wE / 2 + 0.15)], [x0 + e + 0.1, yF + 0.12, zn], [x0 - 0.1, yF + 0.12, zn], canto, 1, 1);
    cruz(x0 + e / 2, yF + 0.1, zn, ermita ? 0.7 : 0.9); if (!ermita) ojo(xa - 0.04, Hn * 0.7, zn, 0.6); }
  else cruz(xa, yR, zn, 0.6);
  if (!conAbside) cruz(conTorre || conEsp ? xb + (ermita ? 0 : 0) : xb, (ermita || conAbside) ? yR : yR, zn, 0.6);
  return { partes: O.cerrar(mats), desc: (ermita ? 'ermita' : 'iglesia') + (conTorre ? (torreCab ? ' con torre en la cabecera' : ' con torre') + (ladrilloT ? ' de ladrillo' : '') : conEsp ? ' con espadaña' : '') + (conAbside ? ', ábside' : '') + (conPortico ? (galeria ? ', galería de arcos' : ', pórtico') : '') + (torreSeg ? ', torre románica' : '') + ', ' + F.k }; }
const azarEdif = seed => { let sem = (seed * 2654435761) >>> 0 || 7; return () => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function matToledano(){ if (TEX_EDIF._tol) return TEX_EDIF._tol;   /* v323 (Carlos, fotos de la iglesia de Vicálvaro): aparejo toledano, cajones de mampostería entre machones e hiladas de ladrillo (la textura son 4 × 4 m) */
  const t = texEdif('toledano', 256, 256, (g, w, h) => { let a = 777; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    g.fillStyle = '#d9cbb8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = -(y / 4 % 2) * 8; x < w; x += 16) { const v = R() * 26 - 13; g.fillStyle = 'rgb(' + (188 + v | 0) + ',' + (98 + v * 0.7 | 0) + ',' + (70 + v * 0.5 | 0) + ')'; g.fillRect(x + 0.6, y + 0.5, 14.8, 3); }
    const cols = ['#b5aa98', '#a59c8e', '#c4b8a2', '#8f887e', '#bfae92', '#d0c6b4'];
    for (const [cy] of [[16], [144]]) for (const cx of [16, 144]) { g.fillStyle = '#d6cfc2'; g.fillRect(cx, cy, 96, 96);   /* cajón */
      for (let k = 0; k < 70; k++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.beginPath(); g.ellipse(cx + 6 + R() * 84, cy + 6 + R() * 84, 5 + R() * 6, 4 + R() * 4, R() * 3, 0, 7); g.fill(); } }
    for (let k = 0; k < 2200; k++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (R() * 0.07) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } });
  return TEX_EDIF._tol = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
/* ---- 6-dic (Carlos: «meter los modelos que tengamos modelizados, todos»; «vallas del Retiro, Campo del Moro, Jardines del Palacio Real… eso también falta»):
   los «hitos» del simulador viejo (recursos/hitos.js: castillos, puentes, puertas, murallas, plazas, verjas, suelos de parques, estanques, singulares)
   y el acueducto de Segovia y el castillo de Medinaceli. Los modelos son los mismos (funciones geo* copiadas arriba); la colocación es nueva:
   cada uno es una entrada «abs» de la lista de monumentos del motor (mundo-motor.js, listaMon). */
/* 22-dic: dentro de los estanques de los hitos no se plantan árboles (en los 4 m de la orilla sí: los cipreses del Palacio de Cristal) */
window.EN_ESTANQUE = (function () { let L = null; const F = []; return (x, y) => { if (!L) { const H = window.RECURSOS_SIM && RECURSOS_SIM.hitos; if (!H) return false; L = []; for (const h of H) { const p = h.tipo === 'lago' ? h.planta : h.tipo === 'estanque' || h.tipo === 'cristal' ? h.agua : null; if (!p || p.length < 4) continue; const P = p.map(([a, o]) => [(o + 4.236414) * 84437.60506571448, (a - 40.016034) * 110574]); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of P) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); } L.push([a0, a1, b0, b1, P]); } }
    for (const [a0, a1, b0, b1, P] of L) { if (x < a0 || x > a1 || y < b0 || y > b1) continue; let d = false, m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; const ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1))); m = Math.min(m, Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t)); } if (d && m > 4) return true; } return false; }; })();
window.hitosMotor = (function () {
  const sombra = { sombra: true }; window.calidad = window.calidad || (() => sombra);
  let MAT = null, MATPAV = null, MATSUE = null;
  const mat = () => MAT || (MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  function lista(api) {   /* api: xy(lat, lon) → [X, Y] del motor; suelo(X, Y) altura que se ve; cerca(X, Y) → {d, w, sup, px, py, tx, ty} o null */
    const out = [], H = (window.RECURSOS_SIM && RECURSOS_SIM.hitos) || [], TAP = window.MONUMENTOS_TAPAN || new Set();
    const hV = (x, z) => { const h = api.suelo(x, -z); return h == null ? 0 : h; };   /* coordenadas de three (z = −norte) */
    const ruta = (x, z) => { if (window.EN_PASARELA && EN_PASARELA(x, -z)) return null; const c = api.cerca(x, -z); return c && c.sup !== 5 ? c : null; };
    const [SX, SY] = api.xy(40.41669, -3.70357);   /* 6-dic: de momento sólo Madrid (a menos de 6 km de Sol) y sin la Plaza Mayor de Chinchón (la bici la atravesaba: hay que rehacerla) */
    H.forEach((h, i) => { if (TAP.has(h.nombre) || h.tipo === 'barrio' || h.tipo === 'iglesia' || h.tipo === 'ermita' || h.tipo === 'plaza') return;
      { const [hx, hy] = api.xy(h.lat, h.lon); if (Math.hypot(hx - SX, hy - SY) > 6000 && (api.soloMadrid !== false || !/^(castillo|torre|puerta|toros|puente|suelo)$/.test(h.tipo))) return; }   /* 23-dic: y los suelos (calles de Segovia) */   /* 21-dic (Carlos: «trae al simulador los monumentos de fuera de Madrid»): con soloMadrid:false, también castillos, torres, puertas (arco de Medinaceli), plazas de toros y puentes de fuera */
      const [X, Y] = api.xy(h.lat, h.lon), qx = X, qz = -Y, loc = arr => (arr || []).map(([la, lo]) => { const [a, b] = api.xy(la, lo); return [a - qx, -b - qz]; });
      const P = loc(h.planta), A = loc(h.agua), Mo = loc(h.monumento), Ls = unirVerja(h, (h.lineas || []).map(loc)), todos = [].concat(P, A, Mo, ...Ls, ...(h.recinto ? [loc(h.recinto)] : []));
      const r = Math.max(20, ...todos.map(([x, z]) => Math.hypot(x, z)));
      const hR0 = (x, z) => hV(qx + x, qz + z);
      const malla = (g, m, y) => { const me = new THREE.Mesh(g, m || mat()); me.position.y = y || 0; me.castShadow = h.tipo !== 'suelo'; me.receiveShadow = true; const G = new THREE.Group(); G.add(me); G.userData.hito = h.nombre; return G; };
      const extremos = (L) => { let lo_ = Infinity, hi = -Infinity; for (const [x, z] of L.concat([[0, 0]])) { const hh = hR0(x, z); lo_ = Math.min(lo_, hh); hi = Math.max(hi, hh); } return [lo_, hi]; };
      let gen = null;
      if (h.tipo === 'toros' && P.length) gen = () => { const [lo_, hi] = extremos(P.concat(...[0.25, 0.5, 0.75].map(k => P.map(q => [q[0] * k, q[1] * k])))); return malla(geoPlazaToros(P, hi - lo_ + 1), null, hi + 0.05); };   /* 22-dic (Segovia): el terreno de dentro asomaba por la arena */
      else if ((h.tipo === 'castillo' || h.tipo === 'estadio') && P.length) gen = () => { const [lo_, hi] = extremos(P), pa = loc(h.patio); return malla(h.tipo === 'castillo' ? geoCastillo(P, pa, hi - lo_ + 1) : geoEstadio(P, hi - lo_ + 1), null, hi); };
      else if ((h.tipo === 'puente' || h.tipo === 'puerta') && P.length) gen = () => { const [lo_, hi] = extremos(P); let g, mT = null;
          if (h.tipo === 'puerta') { if (/Medinaceli/.test(h.nombre || '')) { g = uvPlanar(geoArcoMedinaceli(P), 4); mT = matArenisca(); } else if (/San Vicente/.test(h.nombre || '')) { g = geoPuertaSanVicente(P); mT = matsObra(); } else g = geoPuerta(P); return malla(g, mT, hR0(0, 0)); }
          const alto = Math.max(h.estilo === 'rey' ? 6 : 8, hi - lo_), rr = (h.eje || 0) * Math.PI / 180;
          g = geoPuente(P, { arcos: h.arcos, estilo: h.estilo, alto, drop: 2, eje: h.eje == null ? null : Math.atan2(-Math.cos(rr), Math.sin(rr)) }); return malla(g, null, Math.max(lo_, hi - alto)); };
      else if (h.tipo === 'muralla' || h.tipo === 'plaza' || h.tipo === 'torre') gen = () => { const lin = (h.lineas ? Ls : [P]), base = hR0(0, 0), hR = (x, z) => hR0(x, z) - base;
          return malla(h.tipo === 'muralla' ? geoMuralla(lin, hR) : h.tipo === 'plaza' ? geoPlazaMayor(lin[0], hR) : geoTorreReloj(lin[0], hR), null, base); };
      else if (h.tipo === 'ruinas') gen = () => { const [lo_, hi] = extremos([[-15, -11], [15, -11], [15, 11], [-15, 11]]); return malla(geoRuinas({ largo: h.largo, ancho: h.ancho, rumbo: h.rumbo, drop: hi - lo_ + 1 }), null, hi - 0.3); };
      else if (h.tipo === 'cocheras' && h.recinto) gen = () => { const Rc = loc(h.recinto), V = (h.vias || []).map(v => ({ p: loc(v.p), c: v.c })), Nv = (h.naves || []).map(n => ({ p: loc(n.p), n: n.n, tipo: n.tipo })), [lo_, hi] = extremos(Rc); return malla(geoCocheras(Rc, V, Nv, hi - lo_ + 1), null, (hi + lo_) / 2); };
      else if (['alcala', 'estanque', 'cristal', 'angel', 'cibeles', 'neptuno', 'verja', 'singular', 'suelo', 'lago', 'casetas'].includes(h.tipo)) gen = () => { const base = hR0(0, 0), hR = (x, z) => hR0(x, z) - base;
          const RURAL = c => !!(window.C5 && C5.rural && c.sup !== 6 && c.px != null && C5.rural(c.px, c.py)); const libre0 = (x, z) => { const c = ruta(qx + x, qz + z); return !c || c.d > (h.sub === 'asfalto' ? (window.ASFALTO_36 ? 36 : (c.w || 3) - 0.45) /* 22-dic (Carlos: dientes de hierba entre la calle y la carretera): hasta debajo de la calzada */ /* 22-dic: llegaba a 36 m de la ruta y las calles quedaban en trozos sueltos */ : h.sub === 'glorieta' ? 4.4 : h.sub === 'cesped' && /Isleta/.test(h.nombre || '') ? 1e-9 : (c.w || 3) + (h.nombre === 'Aceras' ? 0.02 : h.sub === 'pavimento' ? 0.3 : h.nombre === 'Explanada' ? 0.05 : 1.5)); }; const unida = window.CALLES_UNIDAS && /^(Calles|Aceras)$/.test(h.nombre || ''), ladera = (x, z) => { /* P146: ver C5.rural en mundo-motor */ const X = qx + x, Y = -(qz + z); if (h.sub === 'asfalto' && X > 10050 && X < 10125 && Y > 103030 && Y < 103112) return false; /* P155: las calles que salen del Azoguejo se quedan enteras, con su borde; cortadas a la mitad acababan en dientes */ if (!C5.rural(X, Y) || (h.sub !== 'asfalto' && C5.santuario(X, Y))) return false; const c = ruta(X, -Y); return !(c && c.sup === 6); }, conLadera = unida && window.LOSA_LADERA !== true && window.C5 && C5.rural, libre = conLadera ? (x, z) => !ladera(x, z) : unida ? () => true : libre0; libre.borde = libre0; if (conLadera) libre.ladera = ladera;   /* las calles unidas ya vienen recortadas por la ruta: no hace falta preguntarlo en cada triángulo */ if (/^Isleta|Isleta/.test(h.nombre || '')) libre.off = 0.2; if (/^Parterre/.test(h.nombre || '')) { libre.off = window.CALLES_UNIDAS ? 0.31 : 0.17; libre.fino = true; } const acera = h.nombre === 'Aceras'; if (acera) { libre.off = 0.24; libre.base0 = base; libre.eje = (x, z) => ruta(qx + x, qz + z); if (window.ESCALINATA_CASCO !== false && window.C5 && C5.enBarrio) libre.casco = (x, z) => { if (C5.enBarrio(qx + x, -(qz + z))) return true; const c = ruta(qx + x, qz + z); return !!(c && c.sup === 6); }; libre.corte = (x, z) => { const c = ruta(qx + x, qz + z); return c && c.z != null ? [c.d - (c.w || 3) - (c.sup === 3 ? 1.2 : RURAL(c) ? 0.8 : 0.02), c.z - base] : null; }; /* P146: fuera de los barrios la losa empieza detrás del arcén de tierra (0,8 m) */ libre.nodo = (x, z) => { const v = nivelLosa(qx + x, -(qz + z), api.suelo, ruta); return v == null ? null : v - base; }; } if (h.nombre === 'Explanada') libre.via = (x, z, v) => { const c = ruta(qx + x, qz + z); if (!c || c.z == null) return null; const e = c.d - (c.w || 3), t = c.z - base - 0.04; if (e > 9) return null; const k = Math.max(0, Math.min(1, (e - 2) / 7)); return Math.max(v - 0.2, t * (1 - k) + v * k); }; const MADC = h.lat > 40.36 && h.lat < 40.5 && h.lon > -3.77 && h.lon < -3.6 && !window.CALLE_BAJA; if (h.sub === 'asfalto' || acera) libre.via = (x, z, v, own) => { const c = ruta(qx + x, qz + z); if (!c || c.z == null) return null; const e = c.d - (c.w || 3), t = c.z - base + (acera ? 0.05 : MADC ? 0.005 : -0.05);   /* 28-dic (Carlos: «trozos bajo el asfalto al nivel de la carretera que no están tapados del todo»): el pavimento de debajo queda hasta 2 cm bajo la calzada y asomaba junto a la línea */
           if (e < 3.4) return acera ? alBorde(c.z - base, e, v, own, t) : Math.min(t + 0.3, Math.max(t, v - 0.09));   /* la acera nunca por debajo del terreno */ if (e > 10) return null; const k = (e - 3.4) / 6.6; return Math.max(v, t * (1 - k) + v * k); };   /* 22-dic (Carlos: «esta rampa de asfalto no queda muy realista»): de 3,4 a 10 m de la calzada, la altura pasa poco a poco de la de la carretera a la del terreno */ if (h.sub === 'asfalto' && unida && window.EN_ACERA_HITO && window.EN_CALLE_HITO && !(h.lat > 40.36 && h.lat < 40.5 && h.lon > -3.77 && h.lon < -3.6)) { const ms = new Map(); libre.sobra = (x, z) => { const X = qx + x, Yy = -(qz + z), c = ruta(X, -Yy); if (!c || c.px == null || c.d < 0.3) return false; const w = c.w || 3, e = c.d - w; if (e < 0.02 || e > 5.5) return false; const nx = (X - c.px) / c.d, ny = (Yy - c.py) / c.d, k = Math.round(c.px) + ',' + Math.round(c.py) + ',' + Math.round(nx) + ',' + Math.round(ny); let eo = ms.get(k); if (eo === undefined) { let hay = false; eo = -1; for (let s = 0.3; s < 6; s += 0.4) { const en = EN_CALLE_HITO(c.px + nx * (w + s), c.py + ny * (w + s), 0); if (en) { hay = true; eo = s; } else if (hay) break; else if (s > 3) break; } if (eo > 4.5) eo = -1; /* una calle que sale de verdad */ else if (eo > 0 && !RURAL(c) && [0.6, 1.2, 2].some(s => EN_ACERA_HITO(c.px + nx * (w + eo + s), c.py + ny * (w + eo + s)))) eo = -1; /* detrás hay acera: es calle */ ms.set(k, eo); } return eo > 0 && e < eo + 1; }; }
      if (h.sub === 'asfalto' && window.AUTOVIAS_ALTAS && AUTOVIAS_ALTAS.toca(X, Y, r)) libre.corte = (x, z) => { const f = AUTOVIAS_ALTAS.fuera(qx + x, -(qz + z)); return f == null ? null : [f, hR(x, z)]; }; /* P203: el asfalto que va por el viaducto no se pinta debajo */
      if (h.sub === 'asfalto' && (h.madrid || (h.lat > 40.3 && h.lat < 40.56 && h.lon > -3.86 && h.lon < -3.55))) libre.mad = true; if (h.sub === 'asfalto') libre.calle = (x, z) => !!(window.EN_CALLE_HITO && EN_CALLE_HITO(qx + x, -(qz + z), 0)); if (h.tipo === 'suelo') libre.cerca = (x, z) => { const c = ruta(qx + x, qz + z); return !!c && c.d < 24; };
          const puerta = (x, z) => { const c = ruta(qx + x, qz + z); return !!c && c.d < c.w + 1.8; };
          const apartar = (x, z) => { const c = ruta(qx + x, qz + z); if (!c || c.px == null || c.d > c.w + 2.6 || c.d < 0.4) return null;   /* 22-dic (Carlos: «has eliminado un trozo de valla del Campo del Moro»; «valla del Retiro rota») */ const dx = (qx + x) - c.px, dz = (qz + z) - (-c.py), L = Math.hypot(dx, dz) || 1, k = (c.w + 2.6) / L; return { p: [c.px + dx * k - qx, -c.py + dz * k - qz], tx: c.tx, tz: -c.ty }; };
          const g = h.tipo === 'suelo' ? geoSuelo(P, hR, h.sub, libre, h.huecos ? h.huecos.map(hh => loc(hh)) : null) : h.tipo === 'singular' ? geoSingular(h.sub, P, hR, loc([h.foco])[0]) : h.tipo === 'alcala' ? geoAlcala(P)
            : h.tipo === 'casetas' ? geoCasetas(P, hR, Math.round(Math.abs(h.lat * 1e6))) : h.tipo === 'lago' ? geoLago(P, hR) : h.tipo === 'estanque' ? geoEstanque(A, TAP.has('Monumento a Alfonso XII') ? null : Mo, hR) : h.tipo === 'cristal' ? geoCristal(P, A, hR)
            : h.tipo === 'verja' ? geoVerja(Ls, hR, null, puerta, apartar) : geoFuente(P, h.tipo, hR);
          if (!g) return new THREE.Group(); const pav = h.tipo === 'suelo' && h.sub === 'pavimento'; if (pav) uvMundo(g, qx, qz, 3.6); else if (h.tipo === 'suelo') uvMundo(g, qx, qz, h.sub === 'cesped' ? 13 : h.sub === 'grava' ? 4 : h.sub === 'patio' ? 9 : 6);
          const m = pav ? (MATPAV = MATPAV || new THREE.MeshLambertMaterial({ map: texGranito(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))
            : h.tipo === 'suelo' ? (h.sub === 'grava' || h.sub === 'patio' ? matExplanada(h.sub) : matSuelo22(h.sub === 'cesped')) : g.userData.obra ? matsObra() : mat();
          if (h.tipo === 'suelo' && window.ZANJA) ZANJA.recorta(m); /* P200 */ return malla(g, m, base); };
      const cel = new Set(); for (const L_ of [h.planta, ...(h.lineas || [])]) for (const q of L_ || []) { const [a_, b_] = api.xy(q[0], q[1]); cel.add(Math.floor(a_ / 1000) + '_' + Math.floor(b_ / 1000)); }
      if (gen) out.push({ celdas: [...cel], lim: h.tipo === 'suelo' && /^(Calles|Aceras|Explanada)$/.test(h.nombre || '') ? 1300 : 2500, id: 'hito' + i + ':' + (h.nombre || h.tipo), x: X, y: Y, giro: 0, escala: 1, desp: 0, sonda: 20, abs: true, r, gen, tipo: h.tipo }); });
    /* 22-dic (Carlos: «personas y contenedores deben apoyarse en la capa que has puesto ahora»): ALTO_PISO(x, y, suelo?) = altura de la acera o la calle unida en ese punto, con la misma cuenta que geoSuelo (cuadrícula de 3 m; cada nudo, el más alto de su alrededor); null si ahí no hay */
    if (window.CALLES_UNIDAS) { const REJ = new Map(); H.forEach(h => { if (h.tipo !== 'suelo' || !/^(Calles|Aceras)$/.test(h.nombre || '')) return; const [X, Y] = api.xy(h.lat, h.lon), xy = a => a.map(q => api.xy(q[0], q[1])), P = xy(h.planta), it = { X, Y, P, HO: (h.huecos || []).map(xy), ac: h.nombre === 'Aceras' }; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of P) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); }
        for (let i = Math.floor(a0 / 50); i <= Math.floor(a1 / 50); i++) for (let j = Math.floor(b0 / 50); j <= Math.floor(b1 / 50); j++) { const k = i + '_' + j; (REJ.get(k) || REJ.set(k, []).get(k)).push(it); } });
      const den = (R, x, y) => { let d = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[i], b = R[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
      window.ALTO_PISO = (x, y, suelo) => { const L = REJ.get(Math.floor(x / 50) + '_' + Math.floor(y / 50)); if (!L) return null; for (const it of L) { if (!den(it.P, x, y) || it.HO.some(h => den(h, x, y))) continue; const S = suelo || api.suelo, off = it.ac ? 0.24 : 0.14, H1 = (u, v) => { const h = S(it.X + u, it.Y - v); return h == null ? null : h + off; };
          const nudo = (p, q) => { const u = p * 3, w = q * 3; if (it.ac && window.LOSA_AL_BORDE !== false) { const kn = p + ',' + q, N_ = suelo ? null : (it.N = it.N || new Map()), ah = performance.now(), g_ = N_ && N_.get(kn); if (g_ && ah - g_[1] < 4000) return g_[0]; const r = nivelLosa(it.X + u, it.Y - w, S, ruta); if (N_) N_.set(kn, [r, ah]); return r; } let v = H1(u, w); if (v == null) return null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]]) { const z = H1(u + a, w + b); if (z != null && z > v && z < v + 1.2) v = z; }
            const c = ruta(it.X + u, -it.Y + w); if (!c || c.z == null) return v; const e = c.d - (c.w || 3), t = c.z + (it.ac ? 0.05 : -0.05); if (e < 3.4) return it.ac ? alBorde(c.z, e, v, H1(u, w) - off, t) : Math.min(t + 0.3, Math.max(t, v - 0.09)); if (e > 10) return v; const k = (e - 3.4) / 6.6; return Math.max(v, t * (1 - k) + v * k); };
          const u = (x - it.X) / 3, w = (it.Y - y) / 3, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, h = [nudo(i, j), nudo(i + 1, j), nudo(i, j + 1), nudo(i + 1, j + 1)]; if (h.some(q => q == null)) return null; const v_ = (h[0] * (1 - a) + h[1] * a) * (1 - b) + (h[2] * (1 - a) + h[3] * a) * b; if (it.ac && window.ESCALINATA !== false && window.LOSA_AL_BORDE !== false) { const gx = (h[1] + h[3] - h[0] - h[2]) / 6, gz = (h[2] + h[3] - h[0] - h[1]) / 6, g2 = gx * gx + gz * gz, EH = window.ESCALINATA_H || 0.3, EU = window.ESCALINATA_U || 0.15; if (g2 > EU * EU && g2 < 2.25) { let t = 1; const c = ruta(x, -y); if (c && c.d != null) { t = Math.max(0, Math.min(1, (c.d - (c.w || 3) - 0.2) / 3)); t = t * t * (3 - 2 * t); } return v_ + (Math.ceil(v_ / EH - 1e-6) * EH - v_) * t; } } return v_; } return null; }; }
    if (api.soloMadrid) return out;
    /* el acueducto de Segovia (sus puntos en coordenadas del mundo: el grupo se deshace de la posición que le da el motor) */
    if (!window.ACUEDUCTO_G)   /* 23-dic: lo sustituye segovia-acueducto.js */
    try { const pts = ACUEDUCTO.map(([la, lo]) => { const [a, b] = api.xy(la, lo); return { x: a, z: -b }; }), cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
      out.push({ id: 'acueducto', x: cx, y: -cz, giro: 0, escala: 1, desp: 0, sonda: 20, abs: true, r: 500, tipo: 'acueducto', gen: () => { const enC = (x, z, dist) => { const c = ruta(x, z), d = c ? c.d : 1e9; return dist ? d : d < 3.2; };
        const Ac = geoAcueducto(pts, hV, enC), me = new THREE.Mesh(Ac.g, matGranitoAcu()); me.castShadow = me.receiveShadow = true; me.position.set(-cx, 0, -cz); const G = new THREE.Group(); G.add(me); return G; } }); } catch (e) {}
    /* el castillo de Medinaceli (planta aproximada; en el viejo salía del edificio de OSM del sitio) */
    try { const CM = CASTILLO_MEDINACELI, [X, Y] = api.xy(CM.lat, CM.lon), [bx, by] = api.xy(CM.pueblo[0], CM.pueblo[1]);
      out.push({ id: 'castilloMed', x: X, y: Y, giro: 0, escala: 1, desp: 0, sonda: 20, abs: true, r: 60, tipo: 'castillo', gen: () => { const P = [[-20, -20], [20, -20], [20, 20], [-20, 20]]; let lo_ = Infinity; for (const [x, z] of P.concat([[0, 0]])) lo_ = Math.min(lo_, hV(X + x, -Y + z));
        const me = new THREE.Mesh(uvPlanar(geoCastilloMedinaceli(P, [bx - X, -(by - Y)]), 4), matArenisca()); me.position.y = lo_ + 0.2; me.castShadow = me.receiveShadow = true; const G = new THREE.Group(); G.add(me); return G; } }); } catch (e) {}
    return out; }
  return { lista };
})();
