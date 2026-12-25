/* 25-dic-2026 (Carlos: «Palacio de Riofrío para modelar», con su lámina de Gemini): el Palacio Real de Riofrío sobre su planta del Catastro (cuadro 7_94).
   Palacio cuadrado de 84 m con patio, tres plantas de 17 vanos por fachada (el módulo de dos vanos de la lámina, repetido), cuerpo central de tres vanos con la puerta y el balcón,
   cornisa, balaustrada con jarrones, escudo dorado en la fachada sur (la de la plaza de armas), patio porticado de siete arcos por lado con la escalera al fondo, y las casas de oficios
   (dos plantas, tejado de teja) en su sitio. Donde el terreno cae, zócalo de granito hasta el suelo. Usa el taller de iglesias-gemini.js.
   MEDIDO: planta y giro (15,5°) del Catastro. SUPUESTO: alto (20 m a la cornisa, de las proporciones del módulo), patio de 40 m, cubierta de teja, alto de las casas de oficios.
   RIOFRIO_G_OFF = true antes de cargar deja el edificio del Catastro */
(function () { if (!window.SIGMON || !window.IGLESIAS_G || window.RIOFRIO_G_OFF) return;
  const HOJA = {"mod": [4, 4, 388, 792], "cen": [402, 4, 376, 556], "esl": [402, 574, 456, 363], "qui": [870, 230, 36, 750], "ros": [842, 4, 64, 64], "gra": [842, 78, 64, 64], "pav": [842, 152, 64, 64], "osc": [916, 4, 32, 32]},
    REC = {"pat": [4, 4, 126, 645], "bal": [140, 4, 152, 120], "esc": [302, 4, 164, 152]}, RW = 512, RH = 656;
  const S = { x: 7169.72, y: 94887.38 }, E = [0.96363, 0.26724], N = [-0.26724, 0.96363], MT = { w: 1024, h: 1024, hoja: HOJA };
  const A = 42.2, B = 41.7, H = 20, NV = 17, PI = 20, F1 = 0.385, F2 = 0.775;   /* medio lado E-O y N-S, alto a la cornisa, vanos por fachada, medio patio, líneas de imposta del módulo */
  let M = null; function mats() { if (M) return M; const TL = new THREE.TextureLoader(), t = (u, r) => { const x = TL.load(u); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; if (r) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(0.6, 0.6); } return x; }, D = { side: THREE.DoubleSide }, c = new THREE.Color(1.3, 1.29, 1.26);
    return M = { h: new THREE.MeshLambertMaterial({ name: 'fachada', map: t('recursos/iglesias-g/riofrio.jpg?v=1'), color: c, ...D }), t: new THREE.MeshLambertMaterial({ map: t('recursos/tejados/arabe-vieja.jpg', 1), ...D }), c: new THREE.MeshLambertMaterial({ map: t('recursos/iglesias-g/riofrio-c.png?v=1'), color: c, alphaTest: 0.5, ...D }) }; }
  function hacer(suelo) { const Q = IGLESIAS_G.taller(S, [S.x, S.y], E, N, MT), C = { p: [], u: [] }, zg = (u, v) => { const [x, y] = Q.mundo(u, v), z = suelo(x, y); return z == null || z !== z ? null : z; };
    const zs = []; for (let u = -A; u <= A; u += 14) for (let v = -B; v <= B; v += 13.9) { const z = zg(u, v); if (z != null) zs.push(z); } zs.sort((a, b) => a - b); const z0 = (zs.length ? zs[Math.floor(zs.length * 0.6)] : 1055) + 0.15;
    /* recorte con transparencia (balaustrada, escudo, arquería del patio) */
    const rec = (a, b, z, h, k) => { const c = REC[k], u = s => (c[0] + 0.5 + s * (c[2] - 1)) / RW, v = t => 1 - (c[1] + 0.5 + (1 - t) * (c[3] - 1)) / RH, p = Q.W(a[0], a[1], z), q = Q.W(b[0], b[1], z), r = Q.W(b[0], b[1], z + h), o = Q.W(a[0], a[1], z + h); Q.tri(C, p, q, r, [u(0), v(0)], [u(1), v(0)], [u(1), v(1)]); Q.tri(C, p, r, o, [u(0), v(0)], [u(1), v(1)], [u(0), v(1)]); };
    const bajo = (a, b, zr) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 8)); let m = zr; for (let i = 0; i <= n; i++) { const z = zg(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (z != null) m = Math.min(m, z); } return m - 1.2; };
    const zocalo = (p, q, zB, zT) => { for (let z = zT; z > zB + 0.05; z -= 4) { const h = Math.min(4, z - zB); Q.cuadro(p, q, z - h, z, 'gra', 0, 1, 1 - h / 4, 1); } };
    /* una fachada del palacio: 7 vanos, cuerpo central de 3 y otros 7 */
    const fachada = (a0, b0, fu, fv, escudo) => { const [a, b] = Q.orden(a0, b0, fu, fv), L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = L / NV, en = s => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L], P = (p, o) => [p[0] + fu * o, p[1] + fv * o], zB = bajo(a, b, z0);
      for (let i = 0; i < NV; i++) { const p = en(i * w), q = en((i + 1) * w); zocalo(p, q, zB, z0); if (i >= 7 && i <= 9) continue; const par = (i < 7 ? i : NV - 1 - i) % 2; Q.cuadro(p, q, z0, z0 + H, 'mod', par ? 0.5 : 0, par ? 1 : 0.5); }
      /* cuerpo central, 0,45 m adelantado; sus plantas se ajustan a las del módulo */
      { const d = 0.45, c0 = en(7 * w), c1 = en(10 * w), T = [[0, 0.357, 0, F1], [0.357, 0.766, F1, F2], [0.766, 1, F2, 1]]; for (const [t0, t1, h0, h1] of T) Q.cuadro(P(c0, d), P(c1, d), z0 + H * h0, z0 + H * h1, 'cen', 0, 1, t0, t1);
        Q.cuadro(c0, P(c0, d), z0, z0 + H, 'gra', 0, 0.2); Q.cuadro(P(c1, d), c1, z0, z0 + H, 'gra', 0, 0.2); Q.plano([c0, c1, P(c1, d), P(c0, d)], z0 + H, 'gra'); zocalo(P(c0, d), P(c1, d), zB, z0); }
      /* cadenas de sillares en las esquinas */
      for (const [s0, s1] of [[0, 1.15], [L - 1.15, L]]) Q.cuadro(P(en(s0), 0.1), P(en(s1), 0.1), z0 + 0.9, z0 + H - 0.9, 'qui');
      /* cornisa volada, balaustrada con jarrones y, en la fachada de la plaza, el escudo */
      { const d = 0.55, m = Math.ceil(NV / 2); for (let i = 0; i < m; i++) { const p = en(L * i / m), q = en(L * (i + 1) / m); Q.cuadro(P(p, d), P(q, d), z0 + H - 0.95, z0 + H, 'mod', 0, 1, 0.955, 1); } Q.plano([a, b, P(b, d), P(a, d)], z0 + H, 'gra'); Q.plano([a, b, P(b, d), P(a, d)], z0 + H - 0.95, 'gra'); Q.cuadro(a, P(a, d), z0 + H - 0.95, z0 + H, 'gra', 0, 0.2, 0, 0.3); Q.cuadro(P(b, d), b, z0 + H - 0.95, z0 + H, 'gra', 0, 0.2, 0, 0.3); }
      for (let i = 0; i < NV; i++) rec(P(en(i * w), -0.12), P(en((i + 1) * w), -0.12), z0 + H, 3.7, 'bal');
      if (escudo) rec(P(en(L / 2 - 3.4), 0.5), P(en(L / 2 + 3.4), 0.5), z0 + H - 0.3, 6.3, 'esc'); };
    fachada([-A, -B], [A, -B], 0, -1, true); fachada([-A, B], [A, B], 0, 1); fachada([-A, -B], [-A, B], -1, 0); fachada([A, -B], [A, B], 1, 0);
    /* patio: siete arcos por lado; detrás, la galería con su pared y su techo; al fondo (norte), la escalera */
    { const n = 7, G = 3.6, HG = 7.4, lado = (a0, b0, fu, fv, esc) => { const [a, b] = Q.orden(a0, b0, fu, fv), L = Math.hypot(b[0] - a[0], b[1] - a[1]), en = s => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], P = (p, o) => [p[0] + fu * o, p[1] + fv * o];
        for (let i = 0; i < n; i++) { rec(en(i / n), en((i + 1) / n), z0, H + 3.7, 'pat'); Q.cuadro(P(en(i / n), -G), P(en((i + 1) / n), -G), z0, z0 + HG, 'ros'); }
        Q.plano([P(a, -G), P(b, -G), b, a], z0 + HG, 'osc'); Q.plano([P(a, -G), P(b, -G), b, a], z0 + 0.06, 'pav');
        if (esc) { const m = 4.65; Q.cuadro(P(en(0.5 - m / L), -G + 0.08), P(en(0.5 + m / L), -G + 0.08), z0 + 0.05, z0 + HG - 0.05, 'esl'); } };
      lado([-PI, -PI], [PI, -PI], 0, 1); lado([-PI, PI], [PI, PI], 0, -1, true); lado([-PI, -PI], [-PI, PI], 1, 0); lado([PI, -PI], [PI, PI], -1, 0);
      for (let u = -PI; u < PI; u += 8) for (let v = -PI; v < PI; v += 8) Q.plano([[u, v], [u + 8, v], [u + 8, v + 8], [u, v + 8]], z0 + 0.06, 'pav'); }
    /* cubierta de teja detrás de la balaustrada */
    Q.anillo([-A + 0.9, -B + 0.9, A - 0.9, B - 0.9], [-PI - 0.5, -PI - 0.5, PI + 0.5, PI + 0.5], z0 + H + 0.25, 0.2, 0);
    /* casas de oficios (planta del Catastro, simplificada en cuatro cuerpos): dos plantas con los vanos del módulo y tejado a cuatro aguas */
    const HD = 10.4, dep = (u0, v0, u1, v1, lados) => { const zc = [zg(u0, v0), zg(u1, v0), zg(u1, v1), zg(u0, v1), zg((u0 + u1) / 2, (v0 + v1) / 2)].filter(z => z != null), zt = (zc.length ? Math.max(...zc) : z0) + 0.1, zb = (zc.length ? Math.min(...zc) : z0) - 1;
      for (const s of lados.split(' ')) { const m = s[0] === 'v' ? [[u0, s === 'v0' ? v0 : v1], [u1, s === 'v0' ? v0 : v1], 0, s === 'v0' ? -1 : 1] : [[s === 'u0' ? u0 : u1, v0], [s === 'u0' ? u0 : u1, v1], s === 'u0' ? -1 : 1, 0], [a, b] = Q.orden(m[0], m[1], m[2], m[3]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / (4 * A / NV))), en = i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n];
        for (let i = 0; i < n; i++) { const p = en(i), q = en(i + 1); Q.cuadro(p, q, zt, zt + 6.2, 'mod', 0, 1, 0, F1); Q.cuadro(p, q, zt + 6.2, zt + HD, 'mod', 0, 1, F2, 1); zocalo(p, q, zb, zt); } }
      Q.tejado(u0, v0, u1, v1, zt + HD, 0.36, [1, 1], 0.5); };
    dep(55.4, -147.5, 71.1, -30.3, 'u0 u1 v1'); dep(A + 0.3, -B + 0.2, 55.4, -30.3, 'v0 v1'); dep(71.1, -134.7, 94, -54.2, 'v0 v1 u1'); dep(7.5, -173.2, 71.1, -147.5, 'v0 v1 u0 u1');
    const m = mats(), G = new THREE.Group(); let tri = 0; for (const [b, mt] of [[Q.H, m.h], [Q.T, m.t], [C, m.c]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.computeVertexNormals(); const me = new THREE.Mesh(g, mt); me.castShadow = me.receiveShadow = true; G.add(me); tri += b.p.length / 9; } G.userData.tri = tri; G.name = 'Palacio de Riofrío'; return G; }
  const W2 = (u, v) => [S.x + E[0] * u + N[0] * v, S.y + E[1] * u + N[1] * v], lista0 = SIGMON.lista, tapa0 = SIGMON.tapa, ZON = [[0, 0, 64], [62, -62, 40], [64, -110, 42], [82, -95, 32], [40, -160, 44]].map(([u, v, r]) => [...W2(u, v), r]);
  /* las zonas llevan la marca «limpio» (5.º dato): dentro no se ponen matas de hierba ni el árbol singular. Se apuntan al cargar (hasta que la lista del motor sea la definitiva) y otra vez al pedir la lista */
  const zonas = () => { try { const Z = window.C5 && C5.zonasMonumento && C5.zonasMonumento(); if (!Array.isArray(Z)) return false; if (!Z.some(q => q[3] === 'riofrio')) for (const z of ZON) Z.push([...z, 'riofrio', 1]); return C5.zonasMonumento().some(q => q[3] === 'riofrio'); } catch (e) { return false; } };
  if (!zonas()) { let n = 0; const t = setInterval(() => { if (zonas() || ++n > 600) clearInterval(t); }, 100); }
  SIGMON.lista = api => { zonas();
    return lista0(api).concat([{ id: 'riofrio', x: S.x, y: S.y, giro: 0, escala: 1, desp: 0, sonda: 20, abs: true, r: 130, clave: '7_94', gen: () => hacer((x, y) => api.suelo(x, y)) }]); };
  SIGMON.tapa = p => { if (tapa0(p)) return true; if (!p || !p.length || Math.abs(p[0][0] - S.x) > 400 || Math.abs(p[0][1] - S.y) > 400) return false; let x = 0, y = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; } x -= S.x; y -= S.y; const u = x * E[0] + y * E[1], v = x * N[0] + y * N[1]; return u > -50 && u < 100 && v > -180 && v < 48; };
  window.RIOFRIO_G = { S, E, N, hacer };
})();
