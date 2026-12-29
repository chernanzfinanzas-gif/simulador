/* 28-dic-2026 (Carlos: «tienes varias láminas de la catedral de Sigüenza y del castillo parador para mejorar su representación»): catedral y castillo-Parador levantados con sus láminas.
   Sustituyen a geoCatedralSig y geoCastilloSig de piezas-elegidas.js (mismo sitio, mismo giro y misma caja en planta). SIG_LAMINAS_OFF = true antes de cargar: vuelven las de antes.
   Cada pared toma su trozo de la lámina (V = vista: hoja y píxeles) y los tramos largos repiten un vano entero en vez de estirarse. Unidades: metros del modelo; x a lo largo, z hacia el sur. */
(function () { if (window.SIG_LAMINAS_OFF || typeof geoCatedralSig !== 'function' || typeof geoCastilloSig !== 'function') return;
  const R = 'recursos/iglesias-g/', V7 = '?v=1', HOJ = { cat: [2576, 496, 480], cas: [2576, 312, 570], pie: [1024, 1024, 0] };
  let MT = null; const mats = () => { if (MT) return MT; const TL = new THREE.TextureLoader(), t = (f, rep) => { const a = TL.load(f); a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8; if (rep) a.wrapS = a.wrapT = THREE.RepeatWrapping; return a; };
    const L = (map, k, cor) => new THREE.MeshLambertMaterial({ map, color: new THREE.Color(k, k * 0.99, k * 0.96), side: THREE.DoubleSide, alphaTest: cor ? 0.5 : 0 });
    return MT = { cat: L(t(R + 'sig-catedral.webp' + V7), 1.5, 1), cas: L(t(R + 'sig-castillo.webp' + V7), 1.75, 1), pie: L(t(R + 'sig-piezas.webp' + V7), 1.4, 1), lcat: L(t(R + 'sig-piedra-cat.jpg' + V7, 1), 1.35), lcas: L(t(R + 'sig-piedra-cas.jpg' + V7, 1), 1.5), teja: L(t('recursos/tejados/arabe-vieja.jpg', 1), 1.15), hierro: new THREE.MeshLambertMaterial({ color: 0x24262a }) }; };
  function taller() { const B = {}, get = k => B[k] || (B[k] = { p: [], u: [] });
    const q = (k, a, b, c, d, ua, ub, uc, ud) => { const o = get(k); o.p.push(...a, ...b, ...c, ...a, ...c, ...d); o.u.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); };
    const uv = (k, x, y) => { const h = HOJ[k]; return [x / h[0], 1 - (y - h[2]) / h[1]]; };
    /* pared con lámina: a = izquierda y b = derecha vistas desde fuera ([x, z]); px0..px1 y yT (arriba)..yB (abajo) en la hoja; h0..h1 metros */
    const cara = (k, a, b, h0, h1, px0, px1, yT, yB) => q(k, [a[0], h0, a[1]], [b[0], h0, b[1]], [b[0], h1, b[1]], [a[0], h1, a[1]], uv(k, px0, yB), uv(k, px1, yB), uv(k, px1, yT), uv(k, px0, yT));
    /* pared lisa de sillería (3,2 m por repetición) */
    const lisa = (k, a, b, h0, h1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.2, s = (a[0] + a[1]) / 3.2 % 1; q(k, [a[0], h0, a[1]], [b[0], h0, b[1]], [b[0], h1, b[1]], [a[0], h1, a[1]], [s, h0 / 3.2], [s + L, h0 / 3.2], [s + L, h1 / 3.2], [s, h1 / 3.2]); };
    const llano = (k, x0, z0, x1, z1, y, r = 3.2) => q(k, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0 / r, -z1 / r], [x1 / r, -z1 / r], [x1 / r, -z0 / r], [x0 / r, -z0 / r]);
    const losa = (px, x0, z0, x1, z1, y) => q('pie', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], uv('pie', px[0], px[1] + px[3]), uv('pie', px[0] + px[2], px[1] + px[3]), uv('pie', px[0] + px[2], px[1]), uv('pie', px[0], px[1]));
    const caja = (k, x0, h0, z0, x1, h1, z1, tapa = true) => { lisa(k, [x0, z1], [x1, z1], h0, h1); lisa(k, [x1, z1], [x1, z0], h0, h1); lisa(k, [x1, z0], [x0, z0], h0, h1); lisa(k, [x0, z0], [x0, z1], h0, h1); if (tapa) llano(k, x0, z0, x1, z1, h1); };
    /* faldón: los dos primeros puntos son el alero */
    const tj = (...P) => { const [a, b] = P, L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, u = p => { const s = (p[0] - a[0]) * dx + (p[2] - a[2]) * dz; return [s / 2.4, Math.hypot(p[0] - a[0] - dx * s, p[1] - a[1], p[2] - a[2] - dz * s) / 2.4]; }, o = get('teja');
      for (let i = 1; i + 1 < P.length; i++) { o.p.push(...P[0], ...P[i], ...P[i + 1]); o.u.push(...u(P[0]), ...u(P[i]), ...u(P[i + 1])); } };
    /* cubierta a cuatro aguas de un rectángulo con vuelo v; hA, alero; hC, cumbrera; lados sin faldón: 'x0 x1 z0 z1' */
    const cub = (x0, z0, x1, z1, hA, hC, v = 0.5, recto = '') => { x0 -= v; z0 -= v; x1 += v; z1 += v; const w = x1 - x0, l = z1 - z0, d = Math.min(w, l) / 2, r = s => recto.includes(s);
      if (w >= l) { const m = (z0 + z1) / 2, a = x0 + (r('x0') ? 0 : d), b = x1 - (r('x1') ? 0 : d); tj([x0, hA, z1], [x1, hA, z1], [b, hC, m], [a, hC, m]); tj([x1, hA, z0], [x0, hA, z0], [a, hC, m], [b, hC, m]); if (!r('x0')) tj([x0, hA, z0], [x0, hA, z1], [a, hC, m]); if (!r('x1')) tj([x1, hA, z1], [x1, hA, z0], [b, hC, m]); }
      else { const m = (x0 + x1) / 2, a = z0 + (r('z0') ? 0 : d), b = z1 - (r('z1') ? 0 : d); tj([x1, hA, z1], [x1, hA, z0], [m, hC, a], [m, hC, b]); tj([x0, hA, z0], [x0, hA, z1], [m, hC, b], [m, hC, a]); if (!r('z0')) tj([x1, hA, z0], [x0, hA, z0], [m, hC, a]); if (!r('z1')) tj([x0, hA, z1], [x1, hA, z1], [m, hC, b]); } };
    const cerrar = () => { const M = mats(); return Object.entries(B).map(([k, o]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.computeVertexNormals(); g.computeBoundingSphere(); return { geo: g, mat: M[k] }; }); };
    return { q, cara, lisa, llano, losa, caja, tj, cub, cerrar }; }

  function catedral() { const T = taller(), k = 0.0742, X0 = -48, zc = 18, Y = y => (968 - y) * k, C = 'cat', P = 'lcat', S = s => zc + s;
    /* --- alzados: de la fila yT a la yB de la lámina; por debajo, zócalo liso hasta -2 */
    const par = (a, b, px0, px1, yT, yB, zoc = true) => { T.cara(C, a, b, Y(yB), Y(yT), px0, px1, yT, yB); if (zoc) T.lisa(P, a, b, -2, Y(yB)); };
    const dos = (f) => { f(1); f(-1); };   /* sur (1) y norte (-1): el mismo alzado, en espejo de planta */
    const lat = (sg, x0, x1, d, px0, px1, yT, yB, zoc) => sg > 0 ? par([x0, S(d)], [x1, S(d)], px0, px1, yT, yB, zoc) : par([x1, S(-d)], [x0, S(-d)], px1, px0, yT, yB, zoc);
    /* torres de los pies */
    const tx0 = X0, tx1 = X0 + 8; for (const sg of [-1, 1]) { const zi = sg > 0 ? S(10.4) : S(-18), zd = sg > 0 ? S(18) : S(-10.4), [f0, f1] = sg > 0 ? [431, 531] : [50, 150];
      par([tx0, zi], [tx0, zd], f0, f1, 485, 962); par([tx0, zd], [tx1, zd], 590, 693, 484, 962); par([tx1, zd], [tx1, zi], 590, 693, 484, 962); par([tx1, zi], [tx0, zi], 590, 693, 484, 962); T.llano(P, tx0, zi, tx1, zd, Y(520)); }
    /* fachada de los pies: portada, rosetón y balaustrada, con sus dos contrafuertes en relieve */
    const xf = X0 + 0.9; T.cara(C, [xf, S(-10.4)], [xf, S(10.4)], Y(965), Y(646), 151, 430, 646, 965); T.lisa(P, [xf, S(-10.4)], [xf, S(10.4)], -2, Y(965));
    for (const [a, b] of [[211, 241], [340, 370]]) { const z0 = S((a - 290.5) * k), z1 = S((b - 290.5) * k), x = X0 - 0.3; T.cara(C, [x, z0], [x, z1], Y(965), Y(686), a, b, 686, 965); T.lisa(P, [x, z0], [x, z1], -2, Y(965)); T.lisa(P, [xf, z0], [x, z0], -2, Y(686)); T.lisa(P, [x, z1], [xf, z1], -2, Y(686)); T.llano(P, x, z0, xf, z1, Y(686)); }
    /* nave: vanos enteros repetidos; pared baja (d 14), tejado de la nave lateral y pared alta (d 6.2) */
    const TR = [[697, 768], [768, 927], [768, 927], [768, 927], [927, 996]]; let x = tx1; const nx0 = x;
    for (const [a, b] of TR) { const w = (b - a) * k; dos(sg => { lat(sg, x, x + w, 14, a, b, 803, 950); lat(sg, x, x + w, 6.2, a, b, 700, 768, false); });
      for (const c of [768, 847, 927]) if (c > a && c <= b) { const xc = x + (c - a) * k; if (xc > nx0 + 44.6) continue; dos(sg => { const d0 = 14, d1 = 15.1, u0 = xc - 0.55, u1 = xc + 0.55; lat(sg, u0, u1, d1, c - 7, c + 7, 812, 950); for (const u of [u0, u1]) T.lisa(P, [u, S(sg * d0)], [u, S(sg * d1)], -2, Y(812)); T.tj([u0, Y(812), S(sg * d1)], [u1, Y(812), S(sg * d1)], [u1, Y(803), S(sg * d0)], [u0, Y(803), S(sg * d0)]); }); }
      x += w; } const cx0 = x, cx1 = x + 8.5, xm = (cx0 + cx1) / 2;
    dos(sg => { const e = [[nx0, Y(803), S(sg * 14.5)], [cx0, Y(803), S(sg * 14.5)], [cx0, Y(766), S(sg * 6.2)], [nx0, Y(766), S(sg * 6.2)]]; sg > 0 ? T.tj(...e) : T.tj(e[1], e[0], e[3], e[2]); });
    T.cub(nx0, S(-6.2), cx0 + 1, S(6.2), Y(701), Y(664), 0.5, 'x0 x1');
    /* crucero: rosetón al sur, ventanal al norte; portada con frontón delante (Puerta del Mercado) */
    par([cx0, S(16.5)], [cx1, S(16.5)], 1019, 1112, 703, 950); par([cx1, S(-16.5)], [cx0, S(-16.5)], 1978, 2119, 706, 800, false); T.lisa(P, [cx1, S(-16.5)], [cx0, S(-16.5)], -2, Y(800));
    dos(sg => { for (const u of [cx0, cx1]) T.lisa(P, [u, S(sg * 6)], [u, S(sg * 16.5)], -2, Y(703)); }); T.cub(cx0, S(-16.5), cx1, S(16.5), Y(703), Y(670), 0.5);
    { const p0 = cx0 - 5.4, p1 = cx0 + 2.4, zf = S(18.6); T.cara(C, [p0, zf], [p1, zf], Y(956), Y(850), 918, 1022, 850, 956); T.lisa(P, [p0, zf], [p1, zf], -2, Y(956));
      const h = Y(850), hf = Y(823), xq = (p0 + p1) / 2; T.q(C, [p0, h, zf], [p1, h, zf], [xq, hf, zf], [xq, hf, zf], [918 / 2576, 1 - (850 - 480) / 496], [1022 / 2576, 1 - (850 - 480) / 496], [968 / 2576, 1 - (822 - 480) / 496], [968 / 2576, 1 - (822 - 480) / 496]);
      T.lisa(P, [p0, S(14)], [p0, zf], -2, h); T.lisa(P, [p1, zf], [p1, S(14)], -2, h); T.tj([p0 - 0.2, h, zf], [p0 - 0.2, h, S(14)], [xq, hf, S(14)], [xq, hf, zf]); T.tj([p1 + 0.2, h, S(14)], [p1 + 0.2, h, zf], [xq, hf, zf], [xq, hf, S(14)]);
      for (let i = 0; i < 4; i++) T.caja(P, p0 + 1.2 - i * 0.35, -2, zf, p1 - 1.2 + i * 0.35, 0.85 - i * 0.2, zf + 0.4 + i * 0.35); }
    /* cimborrio */
    { const a = xm - 4.7, b = xm + 4.7, z0 = S(-5.1), z1 = S(5.1), yA = 630, yB = 690; T.cara(C, [b, z0], [a, z0], Y(yB), Y(yA), 1988, 2117, yA, yB); T.cara(C, [a, z1], [b, z1], Y(yB), Y(yA), 1988, 2117, yA, yB); T.cara(C, [b, z1], [b, z0], Y(672), Y(yA), 1492, 1627, yA, 672); T.cara(C, [a, z0], [a, z1], Y(672), Y(yA), 1492, 1627, yA, 672); T.cub(a, z0, b, z1, Y(yA), Y(588), 0.4); }
    /* torrecilla del crucero, al sureste */
    { const a = cx1 - 0.4, b = cx1 + 3.1, z1 = S(17.1), z0 = S(13.6); for (const [p, q] of [[[a, z1], [b, z1]], [[b, z1], [b, z0]], [[b, z0], [a, z0]], [[a, z0], [a, z1]]]) par(p, q, 1112, 1157, 604, 950); T.cub(a, z0, b, z1, Y(605), Y(580), 0.35); T.llano(P, a, z0, b, z1, Y(655)); }
    /* cabecera: tramo recto y ábside poligonal alto; capillas bajas a los lados. Cada cara toma la vista a la que más mira */
    const hx = cx1, este = z => 1560 - (z - zc) / k, sur = X => 1158 + (X - hx - 0.9) / k, norte = X => 1977 - (X - hx) / k;
    const poli = (Q, yT, yB, zoc, dir) => { for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], nx = -(b[1] - a[1]), nz = b[0] - a[0], E = Math.abs(nx) >= Math.abs(nz) * 0.7; let p0, p1; if (E) { p0 = este(a[1]); p1 = este(b[1]); } else if (a[1] > zc) { p0 = sur(a[0]); p1 = sur(b[0]); } else { p0 = norte(a[0]); p1 = norte(b[0]); } par(a, b, p0, p1, yT, yB, zoc); } };
    const ab = [[hx, S(5.95)], [hx + 5.2, S(5.95)], [hx + 8.6, S(3.1)], [hx + 9.4, S(0)], [hx + 8.6, S(-3.1)], [hx + 5.2, S(-5.95)], [hx, S(-5.95)]]; poli(ab, 706, 947, true); for (let i = 0; i + 1 < ab.length; i++) { const f = p => [hx + (p[0] - hx) * 1.05, Y(705), zc + (p[1] - zc) * 1.08]; T.tj(f(ab[i]), f(ab[i + 1]), [hx + 3, Y(672), zc], [hx, Y(672), zc]); }
    dos(sg => { const Q = [[hx, S(13.4)], [hx + 4.4, S(13.4)], [hx + 7.4, S(10.2)], [hx + 7.4, S(5.9)]], M = Q.map(p => [p[0], zc + sg * (p[1] - zc)]); if (sg < 0) M.reverse(); poli(M, 838, 947, true);
      const hA = Y(838), hB = Y(802), W = p => [p[0], hA, p[1]], c0 = [hx, hB, S(sg * 5.95)], c1 = [hx + 5.2, hB, S(sg * 5.95)]; if (sg > 0) { T.tj(W(M[0]), W(M[1]), c1, c0); T.tj(W(M[1]), W(M[2]), c1); T.tj(W(M[2]), W(M[3]), c1); } else { T.tj(W(M[2]), W(M[3]), c0, c1); T.tj(W(M[1]), W(M[2]), c1); T.tj(W(M[0]), W(M[1]), c1); } });
    /* contrafuertes del ábside */
    for (const [a, b] of [[hx + 8.6, 3.1], [hx + 8.6, -3.1], [hx + 5.2, 5.95], [hx + 5.2, -5.95]]) T.caja(P, a - 0.5, -2, S(b) - 0.5, a + 0.6, Y(730), S(b) + 0.5);
    /* claustro, al norte: crujías con tejado, arquería gótica hacia el patio y jardín */
    { const c0 = X0 + 13, c1 = cx0 - 1, z1 = S(-14.1), z0 = z1 - 33, h = 8.6, f = 6, A = [0, 0, 322, 438]; for (const [p, q] of [[[c0, z1], [c0, z0]], [[c0, z0], [c1, z0]], [[c1, z0], [c1, z1]]]) T.lisa(P, p, q, -2, h - 0.4);
      const i0 = c0 + f, i1 = c1 - f, j0 = z0 + f, j1 = z1 - f; const arq = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 5)); for (let i = 0; i < n; i++) { const e = t => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]; T.cara('pie', e(i), e(i + 1), 0, h, A[0] + 2, A[2] - 2, 2, 436); } };
      arq([i0, j0], [i1, j0]); arq([i1, j1], [i0, j1]); arq([i0, j1], [i0, j0]); arq([i1, j0], [i1, j1]); T.losa([2, 642, 372, 372], i0, j0, i1, j1, 0.08);
      const O = [[c0 - 0.4, z0 - 0.4], [c1 + 0.4, z0 - 0.4], [c1 + 0.4, z1], [c0 - 0.4, z1]], I = [[i0 - 0.8, j0 - 0.8], [i1 + 0.8, j0 - 0.8], [i1 + 0.8, j1 + 0.8], [i0 - 0.8, j1 + 0.8]], M = O.map((p, i) => [(p[0] + I[i][0]) / 2, (p[1] + I[i][1]) / 2]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; T.tj([O[j][0], h - 0.4, O[j][1]], [O[i][0], h - 0.4, O[i][1]], [M[i][0], h + 1.2, M[i][1]], [M[j][0], h + 1.2, M[j][1]]); T.tj([I[i][0], h - 0.5, I[i][1]], [I[j][0], h - 0.5, I[j][1]], [M[j][0], h + 1.2, M[j][1]], [M[i][0], h + 1.2, M[i][1]]); } }
    /* atrio con verja (el de antes): pilares de piedra, barrotes y la puerta con su arco de forja */
    { const xv = X0 - 11, zv0 = S(-20), zv1 = S(20), H = 'hierro'; T.llano(P, xv, zv0, X0 + 0.9, zv1, 0.03);
      const barra = (x0, h0, z0, x1, h1, z1) => T.caja(H, x0, h0, z0, x1, h1, z1, false);
      const tramo = (xa, za, xb, zb) => { const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / 3.2)), ux = (xb - xa) / L, uz = (zb - za) / L; for (let i = 0; i <= n; i++) { const x = xa + ux * L * i / n, z = za + uz * L * i / n; T.caja(P, x - 0.35, -0.5, z - 0.35, x + 0.35, 2.6, z + 0.35); T.caja(P, x - 0.25, 2.6, z - 0.25, x + 0.25, 3.2, z + 0.25); }
        T.caja(P, Math.min(xa, xb) - 0.25, -1.5, Math.min(za, zb) - 0.25, Math.max(xa, xb) + 0.25, 0.5, Math.max(za, zb) + 0.25); for (let s = 0.2; s < L; s += 0.2) { const x = xa + ux * s, z = za + uz * s; barra(x - 0.02, 0.5, z - 0.02, x + 0.02, 2.4, z + 0.02); } barra(Math.min(xa, xb) - 0.03, 2.3, Math.min(za, zb) - 0.03, Math.max(xa, xb) + 0.03, 2.38, Math.max(za, zb) + 0.03); };
      tramo(xv, zv0, xv, zc - 2.5); tramo(xv, zc + 2.5, xv, zv1); tramo(xv, zv0, X0, zv0); tramo(xv, zv1, X0, zv1); for (const z of [zc - 2.5, zc + 2.5]) { T.caja(P, xv - 0.5, -0.5, z - 0.5, xv + 0.5, 4.2, z + 0.5); T.caja(P, xv - 0.3, 4.2, z - 0.3, xv + 0.3, 5, z + 0.3); }
      for (let i = 0; i < 12; i++) { const a = Math.PI * i / 12, b = Math.PI * (i + 1) / 12; barra(xv - 0.04, 4.2 + Math.min(Math.sin(a), Math.sin(b)) * 1.8, zc + Math.cos(b) * 2.2, xv + 0.04, 4.28 + Math.max(Math.sin(a), Math.sin(b)) * 1.8, zc + Math.cos(a) * 2.2); } }
    return { partes: T.cerrar(), tipo: 'catedral' }; }

  function castillo() { const T = taller(), C = 'cas', P = 'lcas', X = 42, Z = 32, v = 0.09, vs = 0.0665, HT = 19.4, HM = 16.6;
    /* alzado: a (izquierda) → b (derecha), de la fila yB a la yT; h1 metros arriba; por debajo del suelo, sillería lisa */
    const par = (a, b, h1, px0, px1, yT, yB, zoc = true) => { T.cara(C, a, b, 0, h1, px0, px1, yT, yB); if (zoc) T.lisa(P, a, b, -2, 0); };
    /* reparte un lienzo en trozos de lámina [px0, px1, ancho relativo] */
    const lienzo = (a, b, h1, L, yT, yB) => { const W = L.reduce((s, t) => s + t[2], 0); let s = 0; const e = t => [a[0] + (b[0] - a[0]) * t / W, a[1] + (b[1] - a[1]) * t / W]; for (const [p, q, w] of L) { par(e(s), e(s + w), h1, p, q, yT, yB); s += w; } };
    /* torres de esquina: x0,z0,x1,z1 y la lámina de cada cara exterior (N S E O) */
    const torre = (x0, z0, x1, z1, F) => { const f = (d, a, b) => { const t = F[d] || F.r; par(a, b, HT, ...t); }; f('N', [x0, z1], [x1, z1]); f('E', [x1, z1], [x1, z0]); f('S', [x1, z0], [x0, z0]); f('O', [x0, z0], [x0, z1]); T.llano(P, x0, z0, x1, z1, HT - 1.3); };
    /* z positivo = fachada de la puerta (lámina 1); x positivo a su derecha */
    const A1 = [50, 133, 654, 862], A2 = [530, 616, 656, 874], B1 = [682, 768, 657, 874], B2 = [1171, 1254, 655, 874], D1 = [1318, 1420, 577, 873], D2 = [1763, 1882, 577, 873], E1 = [1962, 2083, 577, 858], E2 = [2423, 2525, 577, 873];
    torre(-X, Z - 12, -X + 12, Z, { N: A1, O: E2, r: B2 }); torre(X - 12, Z - 12, X, Z, { N: A2, E: D1, r: B1 }); torre(X - 12, -Z, X, -Z + 12, { S: B1, E: D2, r: B1 }); torre(-X, -Z, -X + 12, -Z + 12, { S: B2, O: E1, r: B2 });
    const xi = X - 12, zi = Z - 12, r = 1.6;   /* los lienzos, 1,6 m por detrás de las torres */
    /* norte: lienzos a los lados del cuerpo de la puerta */
    const zn = Z - r; for (const [a, b] of [[-xi, -7.8], [7.8, xi]]) lienzo([a, zn], [b, zn], HM - 1.4, a < 0 ? [[136, 251, 1], [251, 136, 1]] : [[527, 412, 1], [412, 527, 1]], 689, 862);
    const hg = 24.6, zp = Z + 1.6, zq = zp - 5.4; for (const [a, b, p, q] of [[-7.8, -2.6, 253, 304], [2.6, 7.8, 358, 409]]) { par([a, zp], [b, zp], hg, p, q, 599, 866); par([b, zp], [b, zq], hg, p, q, 599, 866); par([b, zq], [a, zq], hg, p, q, 599, 866); par([a, zq], [a, zp], hg, p, q, 599, 866); T.llano(P, a, zq, b, zp, hg - 1.2); }
    { const z = zp - 1.4; par([-2.6, z], [2.6, z], 19, 305, 357, 660, 866); T.llano(P, -2.6, zq, 2.6, z, 17.8); T.lisa(P, [2.6, zq], [-2.6, zq], 0, 19); }
    /* sur, este y oeste */
    const zs = -Z + r; lienzo([xi, zs], [-xi, zs], HM - 1.8, [[770, 1074, 30], [1000, 772, 21], [1114, 1168, 6]], 700, 872);
    { const n = 12, cx = -xi + 9, rr = 2.4; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, p = t => [cx + rr * Math.cos(t), zs - rr * Math.sin(t)]; par(p(a), p(b), HM - 1.4, 1077 + 34 * i / n, 1077 + 34 * (i + 1) / n, 684, 872); } }
    lienzo([X - r, zi], [X - r, -zi], HM - 0.6, [[1423, 1760, 25.5], [1600, 1424, 13]], 642, 872); lienzo([-X + r, -zi], [-X + r, zi], HM - 0.6, [[2086, 2420, 25.5], [2420, 2250, 13]], 642, 858);
    /* crujías: tejado de la muralla hacia el patio y galería de arcos y madera */
    const w = 9.5, X1 = X - r, Z1 = Z - r, u = X1 - w, t = Z1 - w, hA = 12.4, hB = HM - 2.4, hC = hB + 0.9; const O = [[-X1, Z1], [X1, Z1], [X1, -Z1], [-X1, -Z1]], I = [[-u, t], [u, t], [u, -t], [-u, -t]], M = O.map((p, i) => [(p[0] * 0.55 + I[i][0] * 0.45), (p[1] * 0.55 + I[i][1] * 0.45)]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; T.tj([I[j][0] * 0.97, hA - 0.5, I[j][1] * 0.97], [I[i][0] * 0.97, hA - 0.5, I[i][1] * 0.97], [M[i][0], hC, M[i][1]], [M[j][0], hC, M[j][1]]); T.tj([O[i][0], hB - 0.4, O[i][1]], [O[j][0], hB - 0.4, O[j][1]], [M[j][0], hC, M[j][1]], [M[i][0], hC, M[i][1]]); }
    const gal = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 8.4); for (let i = 0; i < n; i++) { const e = s => [a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]; T.cara('pie', e(i), e(i + 1), 0, hA, 332, 742, 96, 612); } const nx = Math.sign(a[0] + b[0]) * 3.2, nz = Math.sign(a[1] + b[1]) * 3.2; T.lisa(P, [a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], 0, hA); };
    gal([-u, -t], [u, -t]); gal([u, t], [-u, t]); gal([-u, t], [-u, -t]); gal([u, -t], [u, t]); { const nx = 7, nz = 5; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) T.losa([386, 642, 378, 376], -X1 + 2 * X1 * i / nx, -Z1 + 2 * Z1 * j / nz, -X1 + 2 * X1 * (i + 1) / nx, -Z1 + 2 * Z1 * (j + 1) / nz, 0.05); }
    T.caja(P, -1.3, 0, -1.3, 1.3, 1.1, 1.3); for (const s of [-1.2, 1.2]) T.caja('hierro', s - 0.05, 1.1, -0.05, s + 0.05, 3.4, 0.05, false); T.caja('hierro', -1.25, 3.35, -0.05, 1.25, 3.45, 0.05, false);
    /* barbacana delante de la puerta (la de antes): muro bajo almenado, con su paso */
    { const zb = Z + 12, xb = 30, hb = 3.6, alm = (xa, za, xc, zd) => { const L = Math.hypot(xc - xa, zd - za), n = Math.floor(L / 1.7), ux = (xc - xa) / L, uz = (zd - za) / L; for (let i = 0; i < n; i++) { const m = (i + 0.5) * L / n, x = xa + ux * m, z = za + uz * m, hx = 0.42 * ux + 0.4 * uz, hz = 0.42 * uz + 0.4 * ux; T.caja(P, x - hx, hb, z - hz, x + hx, hb + 1.2, z + hz); } };
      for (const [a, b] of [[-xb, -3.5], [3.5, xb]]) { T.caja(P, a, -2, zb - 1, b, hb, zb); alm(a, zb - 0.5, b, zb - 0.5); } for (const a of [-xb, xb - 1]) { T.caja(P, a, -2, Z + 0.5, a + 1, hb, zb); alm(a + 0.5, Z + 0.5, a + 0.5, zb); } for (const a of [-3.6, 2.4]) T.caja(P, a, -2, zb - 1.6, a + 1.2, hb + 1.6, zb + 0.4); T.llano(P, -xb, Z - r, xb, zb, 0.03); }
    return { partes: T.cerrar(), tipo: 'castillo' }; }
  geoCatedralSig = catedral; geoCastilloSig = castillo; window.SIG_LAMINAS = { catedral, castillo };
})();
