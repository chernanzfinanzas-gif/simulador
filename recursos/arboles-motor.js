/* 6-dic (Carlos: «los árboles los haría otra vez con un nuevo generador consensuado conmigo… por tipo y por estación con varios modelos que se alternan… copas redondeadas, de este estilo [el Retiro del simulador viejo]… hacen falta hayas, robles con sus colores otoñales, una variedad buena»).
   Generador de árboles del motor. La copa es la del simulador viejo (v276-v293): bolas de icosaedro abolladas, juntas, con sombra propia en el color de vértice y textura de hojas en gris que se multiplica por el tono.
   Nuevo: cada especie tiene 4 modelos distintos (bolas colocadas con una semilla), cada bola con su matiz (la copa no es de un solo color) y paletas por estación.
   Uso: ARBOLES.modelo(especie, estacion, variante) → { copa: BufferGeometry|null, tronco: BufferGeometry, tonos: [hex…], tTronco: hex }; ARBOLES.materiales() → { copa, tronco } */
window.ARBOLES = (function () {
  const T = () => window.THREE;
  function texHojas() { if (texHojas.t) return texHojas.t; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let a = 7; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    g.fillStyle = 'rgb(176,176,176)'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 260; k++) { const x = R() * 256, y = R() * 256, r = 3 + R() * 7, v = 95 + R() * 50; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, R() * 3, 0, Math.PI * 2); g.fill(); }
    for (let k = 0; k < 1400; k++) { const x = R() * 256, y = R() * 256, r = 1.5 + R() * 3.5, v = 185 + R() * 70; g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * 0.97) + ')'; g.beginPath(); g.ellipse(x, y, r * 1.4, r * 0.8, R() * 3, 0, Math.PI * 2); g.fill(); }
    for (const [dx, dy] of [[256, 0], [-256, 0], [0, 256], [0, -256]]) g.drawImage(c, dx, dy);
    const t = new (T().CanvasTexture)(c); t.wrapS = t.wrapT = T().RepeatWrapping; t.anisotropy = 4; t.colorSpace = T().SRGBColorSpace; return (texHojas.t = t); }
  function texCorteza() { if (texCorteza.t) return texCorteza.t; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); let a = 11; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    g.fillStyle = 'rgb(200,200,200)'; g.fillRect(0, 0, 64, 128); for (let k = 0; k < 70; k++) { const x = R() * 64, w = 1 + R() * 3, v = 110 + R() * 90; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, 0, w, 128); }
    for (let k = 0; k < 40; k++) { const y = R() * 128, v = 90 + R() * 40; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(R() * 64, y, 4 + R() * 8, 1.5); }
    const t = new (T().CanvasTexture)(c); t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = T().SRGBColorSpace; return (texCorteza.t = t); }

  /* copa: bolas abolladas (cada una con su matiz «m»), juntas, con sombra propia */
  function bola(r, x, y, z, sy, m, det) { const g = new (T().IcosahedronGeometry)(r, det == null ? 2 : det), P = g.getAttribute('position'), N = g.getAttribute('normal'), v = new (T().Vector3)();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const u = v.clone().normalize(), s0 = x * 3.1 + z * 1.7 + r;
      const n = Math.sin(u.x * 4.3 + s0) * Math.sin(u.z * 3.7 - s0 * 0.7) * 0.6 + Math.sin(u.y * 5.1 + u.x * 2.2 + s0 * 1.3) * 0.4;
      const f = 1 + 0.13 * n - (u.y < -0.3 ? 0.12 * (-u.y - 0.3) : 0); P.setXYZ(i, v.x * f, v.y * f, v.z * f); N.setXYZ(i, u.x, u.y / sy, u.z); }
    g.scale(1, sy, 1); g.translate(x, y, z); g.normalizeNormals(); g.userData.m = m || [1, 1, 1]; return g; }
  function juntar(gs, sinSombra) { const po = [], no = [], mm = []; for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0, n = g.getAttribute('position').count, m = g0.userData.m || [1, 1, 1];
      po.push(...g.getAttribute('position').array); no.push(...g.getAttribute('normal').array); for (let i = 0; i < n; i++) mm.push(m[0], m[1], m[2]); }
    let y0 = Infinity, y1 = -Infinity, cx = 0, cz = 0; const nv = po.length / 3; for (let i = 0; i < nv; i++) { y0 = Math.min(y0, po[i * 3 + 1]); y1 = Math.max(y1, po[i * 3 + 1]); cx += po[i * 3]; cz += po[i * 3 + 2]; } cx /= nv; cz /= nv;
    let rM = 0.01; for (let i = 0; i < nv; i++) rM = Math.max(rM, Math.hypot(po[i * 3] - cx, po[i * 3 + 2] - cz)); const co = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) { const t = (po[i * 3 + 1] - y0) / Math.max(0.01, y1 - y0), fuera = Math.hypot(po[i * 3] - cx, po[i * 3 + 2] - cz) / rM, ny = no[i * 3 + 1], sol = Math.max(0, no[i * 3] * 0.5 + ny * 0.7 + no[i * 3 + 2] * 0.3);
      const v = sinSombra ? 1 : Math.max(0.42, Math.min(1.12, 0.5 + 0.38 * t + 0.16 * fuera + 0.14 * sol + (ny < -0.2 ? -0.12 : 0))); co[i * 3] = v * mm[i * 3]; co[i * 3 + 1] = v * 1.01 * mm[i * 3 + 1]; co[i * 3 + 2] = v * 0.97 * mm[i * 3 + 2]; }
    const uv = new Float32Array(nv * 2); for (let i = 0; i < nv; i++) { uv[i * 2] = (Math.atan2(po[i * 3 + 2] - cz, po[i * 3] - cx) / (2 * Math.PI) + 0.5) * 4; uv[i * 2 + 1] = (po[i * 3 + 1] - y0) / Math.max(0.01, y1 - y0) * 3; }
    const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().Float32BufferAttribute)(po, 3)); g.setAttribute('normal', new (T().Float32BufferAttribute)(no, 3)); g.setAttribute('color', new (T().Float32BufferAttribute)(co, 3)); g.setAttribute('uv', new (T().Float32BufferAttribute)(uv, 2)); return g; }
  /* ramas (invierno de los caducos): cada rama nace en el tronco o en otra rama (v336) */
  function rama(l, r, y, ax, az, rx, rz) { const g = new (T().CylinderGeometry)(r * 0.5, r, l, 5); g.translate(0, l / 2, 0); g.rotateZ(rz); g.rotateX(rx); g.translate(ax, y, az); return g; }
  function ramasUnidas(specs, alto) { const V = (x, y, z) => new (T().Vector3)(x, y, z), sop = [[[0, 0, 0], [0, alto || 2.4, 0]]], geos = [];
    const cerca = q => { let best = null; for (const [a, b] of sop) { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1; let t = ((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1] + (q[2] - a[2]) * ab[2]) / L2; t = Math.max(0, Math.min(1, t)); const s = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t], d = Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]); if (!best || d < best.d) best = { s, d }; } return best; };
    const palo = (s, e, r) => { const d = V(e[0] - s[0], e[1] - s[1], e[2] - s[2]), L = d.length(); if (L < 0.02) return; const g = new (T().CylinderGeometry)(r * 0.85, r, L, 5); g.translate(0, L / 2, 0); g.applyQuaternion(new (T().Quaternion)().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(s[0], s[1], s[2]); geos.push(g); };
    for (const [l, r, y, ax, az, rx, rz] of specs.slice().sort((p, q) => p[2] - q[2])) { const B = [ax, y, az], dir = [-Math.sin(rz), Math.cos(rz) * Math.cos(rx), Math.cos(rz) * Math.sin(rx)], Tp = [B[0] + dir[0] * l, B[1] + dir[1] * l, B[2] + dir[2] * l];
      const c = cerca(B); if (c && c.d > r * 0.6) { palo(c.s, B, r * 1.05); sop.push([c.s, B]); } geos.push(rama(l, r, y, ax, az, rx, rz)); sop.push([B, Tp]); }
    return juntar(geos, true); }
  const tronco = (r0, r1, h) => { const g = new (T().CylinderGeometry)(r1, r0, h, 6); g.translate(0, h / 2, 0); return g; };

  /* especies: forma de la copa (base, alto, ancho, aplastado, nº de bolas, tamaño), tronco y paletas por estación.
     tono por árbol (uno de la paleta) × matiz por bola (±var) → la copa no es plana de color */
  const E = {
    encina:   { base: 1.8, alto: 3.6, ancho: 3.4, sy: 0.62, n: [5, 7], r: [1.3, 2.0], tr: [0.16, 0.3, 2.6], var: 0.07, caduco: false, verano: [0x3b5628, 0x435f2d, 0x354f25, 0x4a6431] },
    roble:    { base: 2.2, alto: 4.6, ancho: 3.2, sy: 0.85, n: [4, 6], r: [1.4, 2.2], tr: [0.16, 0.3, 3.2], var: 0.1, caduco: 'roble',
      primavera: [0x7aa548, 0x86ad52, 0x6f9a3e], verano: [0x4f7a2e, 0x5a8434, 0x476f2a], otono: [0xc9a43a, 0xb8862e, 0xa86a28, 0x9c5a22, 0xd4b046, 0x8a4a1e], invierno: [0x8a6a42, 0x7d5e3a] },
    haya:     { base: 3.0, alto: 6.0, ancho: 3.6, sy: 0.95, n: [5, 7], r: [1.6, 2.6], tr: [0.2, 0.34, 4.0], var: 0.12, caduco: true,
      primavera: [0x8fc04a, 0x9acb55, 0x84b543], verano: [0x4f8a2e, 0x5a9636, 0x467f29], otono: [0xc8781e, 0xd48a24, 0xb8621c, 0xe0a030, 0x9c4e1a, 0xa83c18, 0x8a3416] },
    castano:  { base: 2.4, alto: 5.0, ancho: 3.8, sy: 0.8, n: [5, 7], r: [1.6, 2.4], tr: [0.24, 0.42, 3.0], var: 0.09, caduco: true,
      primavera: [0x7fae45, 0x8ab84e], verano: [0x4c7a2a, 0x557f2e], otono: [0xc89a32, 0xb88228, 0xd4aa3c, 0xa06a24] },
    chopo:    { base: 2.6, alto: 9.0, ancho: 1.7, sy: 1.9, n: [3, 4], r: [1.1, 1.8], tr: [0.17, 0.34, 4.2], var: 0.08, caduco: true, esbelto: true,
      primavera: [0x86b04c, 0x7aa548], verano: [0x5f8f36, 0x6a9a3c, 0x588632], otono: [0xd9b23a, 0xc9a23a, 0xe0c048, 0xb79a3a] },
    fresno:   { base: 2.4, alto: 5.2, ancho: 3.0, sy: 0.9, n: [4, 6], r: [1.2, 1.9], tr: [0.16, 0.28, 3.2], var: 0.08, caduco: true,
      primavera: [0x8ab850, 0x7cab46], verano: [0x5b8c34, 0x66963a], otono: [0xd8c25a, 0xc8b04a, 0xb8a040] },
    platano:  { base: 3.2, alto: 6.4, ancho: 4.2, sy: 0.85, n: [5, 8], r: [1.7, 2.6], tr: [0.24, 0.4, 4.2], var: 0.09, caduco: true,
      primavera: [0x8fb84e, 0x84ad48], verano: [0x5a8a32, 0x638f36], otono: [0xc8a44a, 0xb08a3a, 0xa87a34, 0xd0b058] },
    olmo:     { base: 2.8, alto: 5.8, ancho: 3.8, sy: 0.8, n: [5, 7], r: [1.5, 2.3], tr: [0.2, 0.36, 3.6], var: 0.08, caduco: true,
      primavera: [0x86b24a, 0x7aa644], verano: [0x507f2c, 0x5a8832], otono: [0xd2b440, 0xc4a43a, 0xb89436] },
    pinonero: { base: 4.8, alto: 2.4, ancho: 5.0, sy: 0.42, n: [6, 8], r: [1.6, 2.4], tr: [0.2, 0.36, 5.6], var: 0.06, caduco: false, sombrilla: true, verano: [0x2f5a2a, 0x36602e, 0x2a5226] },
    silvestre:{ base: 4.5, alto: 4.2, ancho: 2.2, sy: 0.8, n: [4, 6], r: [1.0, 1.6], tr: [0.16, 0.3, 5.0], var: 0.06, caduco: false, verano: [0x2a4a22, 0x31552a, 0x24401f], corteza: 0xa0603a },
    sabina:   { base: 0.6, alto: 2.6, ancho: 1.6, sy: 1.05, n: [3, 4], r: [0.9, 1.4], tr: [0.16, 0.3, 1.2], var: 0.06, caduco: false, verano: [0x2f4a33, 0x34503a, 0x2a4430] },
    olivo:    { base: 1.4, alto: 1.6, ancho: 2.4, sy: 0.75, n: [4, 6], r: [0.8, 1.3], tr: [0.14, 0.3, 1.8], var: 0.06, caduco: false, verano: [0x7d8f62, 0x8a9a6c, 0x748859] },
    jara:     { base: 0.2, alto: 0.7, ancho: 1.4, sy: 0.6, n: [3, 5], r: [0.55, 0.9], tr: [0.05, 0.09, 0.4], var: 0.06, caduco: false, mata: true, primavera: [0x5f6e3a, 0xe8e4d8, 0x6a7a40], verano: [0x5f6e3a, 0x6a7a40, 0x56633a] },
    retama:   { base: 0.2, alto: 0.9, ancho: 1.2, sy: 0.9, n: [3, 4], r: [0.5, 0.8], tr: [0.05, 0.09, 0.4], var: 0.05, caduco: false, mata: true, primavera: [0xd2bb3e, 0xc9b23a, 0x7a8a46], verano: [0x6f7f46, 0x7a8a4c] } };
  const ESPECIES = Object.keys(E), ESTACIONES = ['primavera', 'verano', 'otono', 'invierno'];
  const rng = s => { let a = (s * 2654435761) % 2147483647 || 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
  const ram = sp => Object.assign(sp, {});
  const CACHE = new Map();
  /* la copa: un núcleo (elipsoide del tamaño de la copa) y bolas sobre su superficie, más en lo alto y a los lados, menos abajo: copa redonda y abollada, sin bolas sueltas */
  function copa(e, v, det) { const S = E[e], R = rng(1 + ESPECIES.indexOf(e) * 131 + v * 17), hc = S.alto * (0.85 + R() * 0.3), wc = S.ancho * (0.85 + R() * 0.3), ax = wc * (0.85 + R() * 0.3), az = wc * (0.85 + R() * 0.3);
    const m = () => { const k = 1 + (R() - 0.5) * 2 * S.var * 2.2, h = (R() - 0.5) * S.var; return [k * (1 + h), k, k * (1 - h * 1.5)]; };
    const cy = S.base + hc / 2, gs = [], ry = hc / 2, rc = Math.min(ax, az, ry * 1.6) * 0.78;
    gs.push(bola(rc, 0, cy, 0, ry / rc * 0.92, m(), det));
    const n = Math.round((S.n[0] + R() * (S.n[1] - S.n[0])) * 2.2);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 * 2.618 + R() * 0.9, u = S.sombrilla ? 0.15 + R() * 0.7 : -0.35 + Math.pow(R(), 0.7) * 1.3, uu = Math.max(-1, Math.min(1, u)), cr = Math.sqrt(1 - uu * uu);
      const px = Math.cos(a) * cr * ax * 0.78, pz = Math.sin(a) * cr * az * 0.78, py = cy + uu * ry * 0.72, r = (S.r[0] + R() * (S.r[1] - S.r[0])) * (S.sombrilla ? 1 : 0.62);
      if (det === 0 && i % 2) { R(); continue; } gs.push(bola(r, px, py, pz, S.sombrilla ? S.sy : 0.85 + R() * 0.25, m(), det)); }
    return juntar(gs); }
  /* invierno de los caducos: los esqueletos del simulador viejo (v320 «cinco esqueletos distintos», v336 «ramas unidas al tronco», v353 «el chopo, ramas que se abren hacia arriba»), escalados a cada especie */
  const R5 = [[[2.6, 0.13, 2.1, 0, 0, 0.0, 0.65], [2.4, 0.12, 2.3, 0, 0, 0.6, -0.5], [2.2, 0.11, 2.5, 0, 0, -0.7, -0.3], [2.0, 0.1, 2.0, 0, 0, -0.2, 0.9], [2.8, 0.14, 2.4, 0, 0, 0.1, -0.05], [1.6, 0.08, 3.6, 0.4, 0, 0.4, 0.7], [1.5, 0.08, 3.8, -0.3, 0.2, -0.5, -0.6]],
    [[3.4, 0.13, 2.4, 0, 0, 0.05, 0.25], [3.0, 0.11, 2.9, 0, 0, -0.2, -0.3], [2.6, 0.09, 3.4, 0, 0, 0.35, 0.15], [2.2, 0.08, 3.9, 0, 0, -0.3, 0.4], [3.6, 0.15, 2.2, 0, 0, 0.0, 0.0], [1.6, 0.06, 4.6, 0.2, 0, 0.2, -0.5]],
    [[2.2, 0.16, 1.6, 0, 0, 0.3, 0.5], [2.4, 0.12, 2.5, 0.5, 0, -0.4, 0.9], [2.0, 0.1, 2.9, 0.4, 0, 0.7, 0.2], [1.8, 0.09, 2.2, 0.3, 0, -0.9, -0.4], [1.5, 0.07, 3.5, 0.9, 0.1, 0.1, 1.2], [2.6, 0.15, 1.4, 0, 0, 0.2, 0.25]],
    [[2.8, 0.13, 1.2, 0.25, 0, 0.1, -0.35], [2.8, 0.13, 1.2, -0.25, 0, -0.1, 0.35], [2.0, 0.09, 3.3, 1.0, 0, 0.4, -0.6], [2.0, 0.09, 3.3, -1.0, 0, -0.4, 0.6], [1.6, 0.07, 3.6, 0.9, 0.1, -0.6, 0.2], [1.6, 0.07, 3.6, -0.9, -0.1, 0.6, -0.2]],
    [[1.8, 0.2, 1.5, 0, 0, 0.0, 0.0], [2.4, 0.12, 1.8, 0, 0, 0.2, 1.1], [2.4, 0.12, 1.9, 0, 0, -0.3, -1.1], [2.0, 0.1, 2.1, 0, 0, 1.1, 0.2], [2.0, 0.1, 2.0, 0, 0, -1.0, -0.2], [1.4, 0.07, 2.9, 0.6, 0.3, 0.6, 0.8], [1.3, 0.06, 2.8, -0.6, -0.2, -0.5, -0.9]]];
  const CHOPO = [[6.8, 0.15, 2.0, 0, 0, 0, 0.02], [4.6, 0.11, 2.6, 0, 0, 0.32, 0.3], [4.4, 0.1, 3.0, 0, 0, -0.35, -0.28], [4.0, 0.09, 3.6, 0, 0, 0.3, -0.36], [3.8, 0.09, 4.2, 0, 0, -0.28, 0.4], [3.0, 0.07, 5.2, 0, 0, 0.2, 0.25], [2.8, 0.06, 5.8, 0, 0, -0.22, -0.2], [2.0, 0.05, 6.6, 0.4, 0.4, 0.5, 0.45], [2.0, 0.05, 6.4, -0.4, -0.3, -0.45, -0.5], [1.6, 0.04, 7.4, 0.2, 0, 0.35, -0.4]];
  function esqueleto(e, v) { const S = E[e], base = S.esbelto ? CHOPO : R5[(v + ESPECIES.indexOf(e)) % 5], g = ramasUnidas(base), alto0 = S.esbelto ? 9.4 : 5.2, ancho0 = S.esbelto ? 2.4 : 3.6;
    const ky = (S.base + S.alto) / alto0, kx = Math.max(0.8, S.ancho * 2 / ancho0) * 0.75; g.scale(kx * (0.9 + 0.1 * (v % 3)), ky, kx * (1.05 - 0.08 * (v % 2))); g.rotateY(v * 1.3); return g; }
  function modelo(e, est, v, det) { const S = E[e]; if (!S) return null; const k = e + '|' + est + '|' + v + '|' + det; if (CACHE.has(k)) return CACHE.get(k);
    const desnudo = est === 'invierno' && S.caduco === true, seco = est === 'invierno' && S.caduco === 'roble';   /* el roble melojo guarda la hoja seca en invierno */
    const tonos = desnudo ? null : seco ? S.invierno : (S[est === 'invierno' ? 'verano' : est] || S.verano);
    const R = rng(3 + v * 11 + ESPECIES.indexOf(e)), [r0, r1] = S.tr, h = S.mata ? 0.4 : desnudo ? (S.esbelto ? 2.0 : 2.4) * (S.base + S.alto) / (S.esbelto ? 9.4 : 5.2) : S.base + S.alto * (S.sombrilla ? 0.45 : 0.4), tr = tronco(r0 * (0.9 + R() * 0.2), r1 * (0.9 + R() * 0.2), h);
    const out = { copa: desnudo ? null : copa(e, v, det), ramas: desnudo ? esqueleto(e, v) : null, tronco: tr, tonos: tonos ? tonos.map(c => est === 'invierno' && !seco ? new (T().Color)(c).multiplyScalar(0.85).getHex() : c) : null, tTronco: S.corteza || (desnudo ? 0x6a5a4a : 0x6a4a30), mata: !!S.mata };
    CACHE.set(k, out); return out; }
  /* ---- plantar en el mundo del motor ----
     Los árboles NO se guardan en ficheros: salen del sitio. Cada cuadro de 25 m del mapa de usos del suelo da su número de árboles y su mezcla de especies; la posición, la forma (1 de 6), el giro, el tamaño (75-125 %) y el tono salen de una semilla del sitio: al volver por el mismo camino están los mismos árboles.
     Fuera: la calzada y 3 m a cada lado, los pueblos (su suelo), el agua, los monumentos. En los parques de Madrid van los árboles del simulador viejo, cada uno en su sitio (recursos/hitos.js, arboledas). */
  const MEZCLA = {   /* clase de uso → [árboles por hectárea, [[especie, peso]…], matas por hectárea] */
    3: [0.6, [['encina', 3], ['olmo', 1]], 0], 4: [2, [['fresno', 2], ['olmo', 1], ['chopo', 1]], 0], 5: [55, [['olivo', 1]], 0], 6: [5, [['fresno', 3], ['encina', 2], ['olmo', 1]], 4],
    7: [3, [['encina', 3], ['sabina', 1]], 14], 8: [5, [['encina', 3], ['sabina', 2]], 70], 9: [70, [['encina', 12], ['sabina', 1]], 25], 10: [10, [['encina', 1]], 3],
    11: [80, [['roble', 12], ['fresno', 2], ['castano', 1]], 8], 12: [80, [['haya', 4], ['roble', 3], ['castano', 3], ['fresno', 2]], 6], 13: [75, [['pino', 1]], 6], 14: [50, [['pinonero', 4], ['encina', 1]], 12],
    15: [65, [['pino', 2], ['encina', 1], ['roble', 1]], 10], 16: [90, [['chopo', 5], ['fresno', 3], ['olmo', 2]], 4], 20: [45, [['platano', 3], ['olmo', 1], ['castano', 1], ['pinonero', 4], ['encina', 2], ['chopo', 1]], 0] };   /* 14-dic noche: parques urbanos con más hoja perenne (piñonero, encina): en invierno los caducos pelados casi no se veían y el parque parecía vacío */
  const MATAS = [['retama', 1], ['jara', 1]], VIEJO = { pino: ['pinonero'], haya: ['platano', 'castano', 'haya'], roble: ['olmo', 'roble', 'platano', 'fresno'], chopo: ['chopo'] };
  const hsh = (x, y, k) => { let h = (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(k | 0, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const pick = (L, r) => { let t = 0; for (const [, w] of L) t += w; let a = r * t; for (const [e, w] of L) { if ((a -= w) <= 0) return e; } return L[L.length - 1][0]; };
  function plantador(api) {
    const FUND_I = 62, FUND_F = 82;
    const B = 100, R_LEJOS = 2600, R_TODOS = 1100, R_DENSO = 650, R_CERCA = 170, R_RIB = 3600,   /* 7-dic (Carlos: «el modelo viejo montaba árboles a 4,5 km… se ven aparecer en la cámara dron»): hasta 3 km, aclarando desde 1,1 km */
      BLQR = new Map(), BLQ = new Map(), MESH = new Map(), G = new (T().Group)(); G.name = 'arboles'; api.G.add(G);
    const ARB = new Map(); let sol = null;   /* arboledas de Madrid por cuadro de 100 m */
    try { const A = (window.RECURSOS_SIM && RECURSOS_SIM.arboledas) || []; for (const [sp, la, lo, e, r] of A) { const [x, y] = api.xy(la, lo), k = Math.floor(x / B) + '_' + Math.floor(y / B); let L = ARB.get(k); if (!L) ARB.set(k, L = []); L.push([x, y, sp, e, r]); } sol = api.xy(40.41669, -3.70357); } catch (e) {}
    const especieAlt = (e, z) => e !== 'pino' ? e : z > 1250 ? 'silvestre' : 'pinonero';
    /* 6-dic (Carlos: «la vegetación de ribera se ve poco tramo de río»): la ribera, aparte, para plantarla también lejos (hasta R_RIB) */
    function ribera(bx, by, out, libre, suelo) { const x0 = bx * B, y0 = by * B; suelo = suelo || api.suelo;
      if (api.agua) { const W = api.agua(), bb = [x0 - 20, y0 - 20, x0 + B + 20, y0 + B + 20];
        for (const c of W.cauces) { if (c.t === 'canal' || !c.p || c.p.length < 2) continue; if (!c.bbArb) { let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (const q of c.p) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); } c.bbArb = [a0, b0, a1, b1]; }
          if (c.bbArb[2] < bb[0] || c.bbArb[0] > bb[2] || c.bbArb[3] < bb[1] || c.bbArb[1] > bb[3]) continue; const rio = c.t === 'river', paso = rio ? 6 : 9, prob = rio ? 0.8 : 0.45, w = (c.w || 2) / 2;
          for (let i = 0; i < c.p.length - 1; i++) { const [ax, ay] = c.p[i], [qx, qy] = c.p[i + 1], L = Math.hypot(qx - ax, qy - ay); if (L < 0.5) continue; const ux = (qx - ax) / L, uy = (qy - ay) / L;
            for (let s0 = 0; s0 < L; s0 += paso) { const mx = ax + ux * s0, my = ay + uy * s0; if (mx < x0 || mx >= x0 + B || my < y0 || my >= y0 + B) continue;
              for (const lado of [-1, 1]) { const r = hsh(mx * 4, my * 4, lado + 40); if (r > prob) continue; const off = w + 2 + hsh(mx * 4, my * 4, lado + 41) * (rio ? 9 : 5), along = (hsh(mx * 4, my * 4, lado + 42) - 0.5) * paso;
                const x = mx - uy * off * lado + ux * along, y = my + ux * off * lado + uy * along; if (!libre(x, y, 3)) continue; let mojado = false; for (const l of W.laminas) if (api.enLamina(x, y, l)) { mojado = true; break; } if (mojado) continue;
                const z = suelo(x, y); if (z == null || z < 5) return null; const e = pick([['chopo', 5], ['fresno', 4], ['olmo', 1]], hsh(x * 3, y * 3, 43));
                out.push([x, y, z, e, Math.floor(hsh(x, y, 7) * 6), 0.8 + hsh(x, y, 8) * 0.45, hsh(x, y, 12) * 6.283, Math.floor(hsh(x * 10, y * 10, 9) * 97)]); } } } } }
      return out; }
    function bloqueRibera(bx, by) { if (api.usoListo && !api.usoListo(bx * B + 50, by * B + 50)) return null; if (api.aguaListo && !api.aguaListo(bx * B + 50, by * B + 50)) return null; const Z = api.zonas();
      const libre = (x, y, holg) => { if (api.enPueblo(x, y)) return false; if (api.noPlantar && api.noPlantar(x, y)) return false; const c = api.carretera(x, y); if (c && c.sup !== 5 && c.d < c.w + holg) return false; for (const [zx, zy, r] of Z) if (Math.abs(x - zx) < r && Math.abs(y - zy) < r && Math.hypot(x - zx, y - zy) < r) return false; return true; };
      return ribera(bx, by, [], libre, (x, y) => { const z = api.suelo(x, y); return z != null ? z : (api.sueloLejos ? api.sueloLejos(x, y) : null); }); }
    function bloque(bx, by) { const DB = window.ARB_DBG || (window.ARB_DBG = { uso: 0, agua: 0, suelo: 0, ribera: 0, ok: 0 }); if (api.usoListo && !api.usoListo(bx * B + 50, by * B + 50)) { DB.uso++; return null; } if (api.aguaListo && !api.aguaListo(bx * B + 50, by * B + 50)) { DB.agua++; return null; } const out = [], x0 = bx * B, y0 = by * B, enMadrid = sol && Math.hypot(x0 + 50 - sol[0], y0 + 50 - sol[1]) < 9000, Z = api.zonas();
      const libre = (x, y, holg) => { if (api.enPueblo(x, y)) return false; if (api.noPlantar && api.noPlantar(x, y)) return false; const c = api.carretera(x, y); if (c && c.sup !== 5 && c.d < c.w + holg) return false; for (const [zx, zy, r] of Z) if (Math.abs(x - zx) < r && Math.abs(y - zy) < r && Math.hypot(x - zx, y - zy) < r) return false; return true; };
      const poner = (x, y, e, esc, r1, r2) => { const z = api.suelo(x, y); if (z == null || z < 5) return false; out.push([x, y, z, e, Math.floor(r1 * 6), esc, r2 * 6.283, Math.floor(hsh(x * 10, y * 10, 9) * 97)]); return true; };
      for (const [x, y, sp, e, r] of (ARB.get(bx + '_' + by) || [])) { const L = VIEJO[sp] || [sp]; if (!libre(x, y, 2)) continue; if (poner(x, y, L[Math.floor(hsh(x * 7, y * 7, 3) * L.length)], Math.max(0.7, Math.min(1.4, e || 1)), hsh(x, y, 4), r == null ? hsh(x, y, 5) : r) === false) return null; }
      let invCerca = false; for (let da = -1; da <= 1 && !invCerca; da++) for (let db = -1; db <= 1; db++) if ((ARB.get((bx + da) + '_' + (by + db)) || []).length) { invCerca = true; break; }
      for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const X0 = x0 + cx * 25, Y0 = y0 + cy * 25, cl = api.clase(X0 + 12.5, Y0 + 12.5), M = MEZCLA[cl] || ((cl === 1 || cl === 2) && api.huecoCiudad && [[12.5, 12.5], [4, 4], [21, 4], [4, 21], [21, 21]].some(([a, b]) => api.huecoCiudad(X0 + a, Y0 + b)) ? MEZCLA[8] : null); if (!M) continue;   /* 15-dic: huecos de la ciudad en Madrid, como matorral */
        if (enMadrid && invCerca && (cl === 6 || cl === 20 || cl === 3 || cl === 4)) continue;   /* los parques de Madrid llevan sus árboles de verdad; 14-dic noche (Carlos: «la decoración de los sitios que no tienen decoración»): solo donde el inventario tiene árboles en este cuadro o en los de al lado. Medido: los parques de Vicálvaro (6-9 km de Sol) tenían 0 árboles de inventario y se quedaban vacíos (km 14,6 de la ruta: 0 árboles) */
        for (const [dens, lista, mata] of [[M[0], M[1], false], [M[2], MATAS, true]]) { const n0 = dens * 0.0625 * (mata ? 1 : 0.5),   /* 15-dic A26 (Carlos: «reducir a la mitad los árboles nos permita plantar una parte más amplia»): la mitad de árboles, las matas igual */ n = Math.floor(n0) + (hsh(X0, Y0, mata ? 21 : 11) < n0 % 1 ? 1 : 0);
          for (let k = 0; k < n; k++) { const x = X0 + hsh(X0, Y0, k * 7 + (mata ? 501 : 1)) * 25, y = Y0 + hsh(X0, Y0, k * 7 + (mata ? 502 : 2)) * 25; if (!libre(x, y, mata ? 1.5 : 3)) continue;
            let e = pick(lista, hsh(x * 3, y * 3, 6)); const z = api.suelo(x, y); if (z == null || z < 5) { DB.suelo++; return null; } e = especieAlt(e, z); if (!E[e]) continue;
            out.push([x, y, z, e, Math.floor(hsh(x, y, 7) * 6), 0.75 + hsh(x, y, 8) * 0.5, hsh(x, y, 12) * 6.283, Math.floor(hsh(x * 10, y * 10, 9) * 97)]); } } }
      /* 6-dic (Carlos: «has de meter arboleda de ribera»): a lo largo de ríos y arroyos, una fila a cada orilla (chopo, fresno, olmo) */
      /* 6-dic (Carlos: grietas negras, río desaparecido, valle inundado en Sigüenza): la caja del río se guarda en bbArb; antes se escribía en c.bb, y el agua toma por LAGO todo lo que tiene .bb */
      if (ribera(bx, by, out, libre) === null) { DB.ribera++; return null; }
      for (const t of (EXTRA.get(bx + '_' + by) || [])) { if (window.C5 && C5.enEdificioL && C5.enEdificioL(t[0], t[1])) continue; if (window.C5 && C5.enCalzada && C5.enCalzada(t[0], t[1], 1)) continue;   /* 24-dic P110 */   /* 15-dic: tampoco los de las plazas dentro de un bloque de relleno */ if (!t.zOk && window.C5 && C5.sueloVis) { const z = C5.sueloVis(t[0], t[1]); if (z != null) { t[2] = z; t.zOk = true; } } out.push(t); }   /* altura del suelo que se ve (la rejilla del pueblo podía quedar hasta 0,65 m más alta) */   /* 7-dic: árboles de plazas y parques (decorados.js) */
      DB.ok++; return out; }
    let ultimo = null, est = -1, ocupado = false, LEJOS = null; const USADOS_F = new Set();
    /* 7-dic: árboles que ponen otros (plazas y parques de decorados.js), por bloque de 100 m; al llegar, se rehace su bloque */
    const EXTRA = new Map(), DE = new Map(), SUCIOS = new Set(), REH = new Set();
    window.ARBOLES_EXTRA_PONER = (dueno, lista) => { for (const k of (DE.get(dueno) || [])) { EXTRA.delete(k); SUCIOS.add(k); } const ks = new Set();
      for (const t of lista) { const k = Math.floor(t[0] / B) + '_' + Math.floor(t[1] / B); let L = EXTRA.get(k); if (!L) EXTRA.set(k, L = []); L.push(t); ks.add(k); SUCIOS.add(k); } DE.set(dueno, [...ks]); };
    for (const [d, l] of (window._ARBOLES_EXTRA_PEND || [])) window.ARBOLES_EXTRA_PONER(d, l);
    /* 8-dic (Carlos: «anarquía en el árbol, salen dentro de las naves»): medido en Sigüenza, 85 árboles del campo dentro de pueblos y naves. El trozo de campo
       se plantaba ANTES de que se construyera el pueblo o la nave de al lado y ya no se volvía a mirar. Al construirse uno, se replantan los trozos que toca */
    window.ARBOLES_REPLANTAR = (x0, y0, x1, y1) => { for (let by = Math.floor(y0 / B); by <= Math.floor(y1 / B); by++) for (let bx = Math.floor(x0 / B); bx <= Math.floor(x1 / B); bx++) { const k = bx + '_' + by; if (BLQ.has(k)) SUCIOS.add(k); } };
    const M4 = new (T().Matrix4)(), Q = new (T().Quaternion)(), V = new (T().Vector3)(), S3 = new (T().Vector3)(), EJE = new (T().Vector3)(0, 1, 0), COL = new (T().Color)();
    function fundido(mat, esPostal) { const k = esPostal ? '_fP' : '_fM'; if (mat.userData[k]) return mat.userData[k]; const m2 = mat.clone(); m2.userData = {}; mat.userData[k] = m2;
      m2.onBeforeCompile = sh => { sh.uniforms.uFI = { value: FUND_I }; sh.uniforms.uFF = { value: FUND_F };
        sh.vertexShader = 'varying float vFD;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvec4 wpF = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\n#else\nvec4 wpF = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);\n#endif\nvFD = distance(wpF.xz, cameraPosition.xz);');
        sh.fragmentShader = 'varying float vFD;\nuniform float uFI;\nuniform float uFF;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ float fh = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453); float fk = clamp((vFD - uFI) / (uFF - uFI), 0.0, 1.0); ' + (esPostal ? 'if (fh >= fk) discard;' : 'if (fh < fk) discard;') + ' }'); };
      m2.customProgramCacheKey = () => (esPostal ? 'fundP' : 'fundM') + (mat.customProgramCacheKey ? mat.customProgramCacheKey() : ''); return m2; }
    function malla(key, geo, mat, n, sombra) { let m = MESH.get(key); if (!m || m.count0 < n) { if (m) { G.remove(m); m.dispose(); } const cap = Math.max(16, Math.ceil(n * 1.4)); m = new (T().InstancedMesh)(geo, mat, cap); m.count0 = cap; m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = true; m.instanceMatrix.setUsage(T().DynamicDrawUsage); MESH.set(key, m); G.add(m); } return m; }
    function actualizar(x, y) { if (ocupado) return; const e = api.estacion(); if (e !== est) { est = e; ultimo = null; } if (window.ARBOLES_NUEVOS && ARBOLES_NUEVOS.cambio) { ARBOLES_NUEVOS.cambio = false; ultimo = null; } if (SUCIOS.size) { for (const k of SUCIOS) REH.add(k); SUCIOS.clear(); ultimo = null; }   /* 15-dic: el trozo marcado conserva sus árboles hasta tener los nuevos (antes se borraba y, mientras se rehacía, los árboles cercanos desaparecían y volvían) */
      if (ultimo && Math.hypot(x - ultimo[0], y - ultimo[1]) < 15 && !ultimo.falta) return;   /* 7-dic tarde (Carlos: «un % de los árboles cambian de forma pocos metros antes de pasar»): cada 15 m (antes 40) */ ocupado = true;
      /* 8-dic (vídeo de Carlos: «siguen los saltos desde atrás»): medido, 62 congelones de 67-100 ms en 32 s, a la par con «árboles» (+66). El recálculo
         (cada 15 m) reescribía de golpe 15.000-30.000 árboles. Ahora va por partes: como mucho 4 ms por imagen, y sigue en la siguiente */
      const it = trabajo(x, y), seguir = () => { let r; const tq_ = performance.now(); try { r = it.next(); } catch (e) { ocupado = false; throw e; } finally { const dq_ = performance.now() - tq_, Q_ = window.__ARBQ || (window.__ARBQ = { n: 0, max: 0, sobre8: 0, trabajos: 0 }); Q_.n++; if (dq_ > Q_.max) Q_.max = dq_; if (dq_ > 8) Q_.sobre8++; } if (r.done) { ocupado = false; window.__ARBQ.trabajos++; return; } requestAnimationFrame(seguir); }; seguir(); }
    function* trabajo(x, y) { const t0 = performance.now(); let falta = false, tS = t0, tPl = 0, nAg = 0; const TOPE = window.ARB_TOPE || (!ultimo || (ultimo.falta && !(window.C5 && C5.arboles && C5.arboles.arboles > 9000)) ? 120 : 8);   /* 22-dic (Carlos: «20 segundos han tardado en cargar los árboles»): con 6 ms de siembra por pasada (dos por segundo) no daba abasto. El trabajo ya cede cada 4 ms, así que sembrar más por pasada no para la imagen */   /* tPl: ms plantando trozos nuevos en este trabajo (como antes, hasta 6) */ const cede = () => performance.now() - tS > 4;
      /* 7-dic (Carlos: «siguen saliendo tirones»): los árboles de más de 1,1 km se recolocan solo cada 250 m (mallas aparte); los cercanos, cada 40 m */
      const doFar = !ultimo || !LEJOS || LEJOS.falta || Math.hypot(x - LEJOS[0], y - LEJOS[1]) > 250, FX = doFar ? x : LEJOS[0], FY = doFar ? y : LEJOS[1], RC = 350, RB = doFar ? R_LEJOS : RC + Math.hypot(x - FX, y - FY);   /* 7-dic tarde (tirones: «árboles» hasta 81 ms): cerca = los de menos de 350 m del punto del último recálculo lejano (se rehacen cada 15 m); el resto, cada 250 m. Sin huecos ni repetidos: lo decide la distancia a ese punto */
      try { const bx0 = Math.floor((x - R_LEJOS) / B), bx1 = Math.floor((x + R_LEJOS) / B), by0 = Math.floor((y - R_LEJOS) / B), by1 = Math.floor((y + R_LEJOS) / B);
        for (const k of BLQ.keys()) { const [a, b] = k.split('_').map(Number); if (Math.hypot(a * B + 50 - x, b * B + 50 - y) > R_LEJOS + 400) { BLQ.delete(k); REH.delete(k); } }
        const lista = [], ANL = !!(window.ARBOLES_NUEVOS && ARBOLES_NUEVOS.activo !== false && ARBOLES_NUEVOS.listo(ESTACIONES[est]));   /* árboles nuevos solo cuando está todo listo (todos a la vez) */
        const orden = []; for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) { const dd = Math.hypot(bx * B + 50 - x, by * B + 50 - y); if (dd <= RB + 75) orden.push([dd, bx, by]); } orden.sort((p, q) => p[0] - q[0]);   /* primero los cercanos */
        for (const [, bx, by] of orden) { if (cede()) { yield; tS = performance.now(); } const k = bx + '_' + by; let L = BLQ.get(k);
          if (L === undefined) { if (tPl > TOPE) { falta = true; continue; } { const tp_ = performance.now(); L = bloque(bx, by); tPl += performance.now() - tp_; } if (L) { BLQ.set(k, L); REH.delete(k); } else { falta = true; continue; } }
          else if (REH.has(k)) { if (tPl > TOPE) falta = true; else { const tp_ = performance.now(), L2 = bloque(bx, by); tPl += performance.now() - tp_; if (L2) { L = L2; BLQ.set(k, L); REH.delete(k); } else falta = true; } } lista.push(L); }
        const listaR = [];
        if (doFar) { const n = Math.ceil(R_RIB / B), cx = Math.floor(x / B), cy = Math.floor(y / B); for (const k of BLQR.keys()) { const [a, b] = k.split('_').map(Number); if (Math.hypot(a * B + 50 - x, b * B + 50 - y) > R_RIB + 400) BLQR.delete(k); }
          for (let by = cy - n; by <= cy + n; by++) for (let bx = cx - n; bx <= cx + n; bx++) { const dc = Math.hypot(bx * B + 50 - x, by * B + 50 - y); if (dc > R_RIB + 75 || dc < R_LEJOS - 75) continue; const k = bx + '_' + by; let L = BLQR.get(k);
            if (L === undefined) { if (tPl > TOPE) { falta = true; continue; } { const tp_ = performance.now(); L = bloqueRibera(bx, by); tPl += performance.now() - tp_; } if (L) BLQR.set(k, L); else { falta = true; continue; } } listaR.push(L); } }
        const nom = ESTACIONES[est], grupos = new Map();
        for (const L of listaR) { if (cede()) { yield; tS = performance.now(); } for (const t of L) { const d = Math.hypot(t[0] - x, t[1] - y); if (d <= R_LEJOS || d > R_RIB) continue; const key = t[3] + '|' + t[4] + '|0|f'; let g = grupos.get(key); if (!g) grupos.set(key, g = []); g.push(t); } }
        for (const L of lista) { if (cede()) { yield; tS = performance.now(); } for (const t of L) { if ((++nAg & 31) === 0 && cede()) { yield; tS = performance.now(); } const d = Math.hypot(t[0] - x, t[1] - y); if (d > R_LEJOS) continue; const lejano = Math.hypot(t[0] - FX, t[1] - FY) > RC; if (!lejano && !t.zOk && window.C5 && C5.sueloVis) { const z = C5.sueloVis(t[0], t[1]); if (z != null) { if (Math.abs(z - t[2]) > 0.03) { t[2] = z; t.mz = t.mzn = t.mzl = null; } t.zOk = true; } }   /* 7-dic noche: de cerca, a la altura exacta del terreno fino */ if (lejano && !doFar) continue; if (d > R_TODOS && (t[3] === 'retama' || t[3] === 'jara')) continue;   /* 15-dic: las matas (1-2 m) a más de 1,1 km no llegan a un píxel: no se dibujan */   /* 15-dic A26: ya no se aclaran con la distancia (medido: 40.000 árboles «aparecían» a 1,1-3 km al acercarse, lo que se veía desde el dron); con la mitad de árboles, todos hasta 3 km */   /* hasta 1.100 m, todos (Carlos: «no debe meter más árboles cuando estoy cerca… como si surgieran de la nada»: sin aclarado por distancia) */ /* 7-dic noche (vídeo de Carlos desde el dron: «los árboles cambian de forma uno tras otro»): de postal a árbol de verdad sin salto. Entre FUND_I y FUND_F (62–82 m) se funden punto a punto;
             en esa franja (con margen para los 15 m entre recálculos) el árbol está a la vez como modelo y como postal, y el sombreador decide qué puntos pinta cada uno */
          const conCfg = ANL && ARBOLES_NUEVOS.CFG && ARBOLES_NUEVOS.CFG[t[3]], quiereM = ANL && (conCfg ? d < FUND_F + 16 : d < 70), quiereP = !quiereM || (conCfg && d > FUND_I - 16);
          const vk = (t[3] === 'roble' && t[7] % 20 === 0 ? 'raro' : t[4]), fin = lejano ? '|f' : '';
          if (quiereM) { const key = t[3] + '|' + vk + '|2' + fin; let g = grupos.get(key); if (!g) grupos.set(key, g = []); g.push(t); }
          if (quiereP) { const key = t[3] + '|' + t[4] + '|' + (d < R_CERCA ? 1 : 0) + fin; let g = grupos.get(key); if (!g) grupos.set(key, g = []); g.push(t); } } }
        const usados = new Set(), MT = materiales(); if (!doFar) for (const k of USADOS_F) usados.add(k); else USADOS_F.clear();
        for (const [key, L] of grupos) { if (cede()) { yield; tS = performance.now(); } const [e, v, lod, lej] = key.split('|'), mod = modelo(e, nom, v === 'raro' ? 0 : +v, lod === '0' ? 0 : 1);
          /* 7-dic: cerca, los árboles elegidos en el probador (arboles-nuevos.js); lejos, las bolas, a la altura del modelo nuevo para que no cambie de tamaño al acercarse */
          const AN = ANL ? ARBOLES_NUEVOS : null, NP = lod === '2' && AN ? AN.partes(e, nom, v) : null, PO = lod !== '2' && AN && AN.CFG[e] ? (AN.partes(e, nom, v === 'raro' ? 0 : v % 6), AN.postal(e, nom, v === 'raro' ? 0 : v % 6)) : null, fac = NP || PO ? 1 : escalaLejos(e), MV = NP ? AN.matVar(e, v) : null;
          const partes = NP ? NP.map((q, i) => ['n' + i, q.geo, q.mat, [0xffffff]]) : PO ? [['po', PO.geo, PO.mat, [0xffffff]]] : [['c', mod.copa, MT.copa, mod.tonos], ['r', mod.ramas, MT.ramas, [0x6a5a4a, 0x5e5042, 0x75644f]], ['t', mod.tronco, MT.tronco, [mod.tTronco]]];
          for (const [p, geo, mat, tonos] of partes) { if (!geo) continue; const kk = key + '|' + p + '|' + nom, m = malla(kk, (geo), (NP ? fundido(mat, false) : PO ? fundido(mat, true) : mat), L.length, lod === '2'); usados.add(kk); if (lej) USADOS_F.add(kk);
            /* 7-dic (Carlos: tirones; el contador daba «árboles» hasta 49 ms): la matriz y el color de cada árbol se calculan una vez y luego solo se copian */
            const MA = m.instanceMatrix.array; let CA = null; if (!m.instanceColor) { COL.setRGB(1, 1, 1); m.setColorAt(0, COL); } CA = m.instanceColor.array;
            for (let i = 0; i < L.length; i++) { const t = L[i], mk = MV ? 'mzn' : fac === 1 ? 'mz' : 'mzl'; if (!t[mk]) { Q.setFromAxisAngle(EJE, t[6]); S3.set(t[5] * fac, t[5] * fac, t[5] * fac); V.set(t[0], t[2] - 0.15, -t[1]); M4.compose(V, Q, S3); if (MV) M4.multiply(MV); t[mk] = Float32Array.from(M4.elements); if (!t.cz) t.cz = {}; }
              MA.set(t[mk], i * 16); const ck = p + nom; let cc = t.cz[ck]; if (!cc) { COL.setHex(tonos[t[7] % tonos.length]); if (p === 'c') COL.multiplyScalar(0.9 + (t[7] % 10) * 0.022); else if (p === 'po' || p[0] === 'n') { const h = (t[7] * 2654435761 >>> 0) / 4294967296, h2 = (t[7] * 40503 % 997) / 997, br = 0.82 + h * 0.3; COL.setRGB(br * (0.96 + h2 * 0.1), br * (1.04 - h2 * 0.14), br * (0.95 - h2 * 0.08)); }   /* 7-dic (Carlos, chopera toda igual): matiz propio por árbol, más claro u oscuro y más amarillo o pardo */ cc = t.cz[ck] = [COL.r, COL.g, COL.b]; } CA[i * 3] = cc[0]; CA[i * 3 + 1] = cc[1]; CA[i * 3 + 2] = cc[2]; }
            m.count = L.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = true; } }
        for (const [k, m] of MESH) if (!usados.has(k)) { m.count = 0; m.visible = false; }
        ultimo = [x, y]; ultimo.falta = falta; if (doFar) { LEJOS = [x, y]; LEJOS.falta = falta; } api.info && api.info({ ribera: listaR.reduce((a, L) => a + L.length, 0), bloques: BLQ.size, arboles: [...grupos.values()].reduce((s, L) => s + L.length, 0), mallas: usados.size, ms: Math.round(performance.now() - t0) });
      } finally { ocupado = false; } }
    const ESC = {}; function escalaLejos(e) { if (ESC[e] != null) return ESC[e]; const an = window.ARBOLES_NUEVOS && ARBOLES_NUEVOS.alto(e); if (!an) return ESC[e] = 1; const m = modelo(e, 'verano', 0, 0), g = m && (m.copa || m.tronco); if (!g) return ESC[e] = 1; g.computeBoundingBox(); const h = g.boundingBox.max.y; return ESC[e] = h > 0.5 ? Math.max(0.6, Math.min(2.5, an / h)) : 1; }
    return { actualizar, grupo: G, arbolesCerca: (x, y, r) => { const out = [], b0x = Math.floor((x - r) / B), b1x = Math.floor((x + r) / B), b0y = Math.floor((y - r) / B), b1y = Math.floor((y + r) / B);   /* 9-dic: para las hojas de otoño (hojas-motor.js) */
      for (let bx = b0x; bx <= b1x; bx++) for (let by = b0y; by <= b1y; by++) { const L = BLQ.get(bx + '_' + by); if (!L) continue; for (const t of L) if (Math.abs(t[0] - x) < r && Math.abs(t[1] - y) < r) out.push(t); } return out; } }; }
  let MATS = null; function materiales() { return MATS || (MATS = { copa: new (T().MeshLambertMaterial)({ color: 0xffffff, vertexColors: true, map: texHojas() }), tronco: new (T().MeshLambertMaterial)({ color: 0xffffff, map: texCorteza() }), ramas: new (T().MeshLambertMaterial)({ color: 0xffffff, vertexColors: true, map: texCorteza() }) }); }
  return { modelo, materiales, ESPECIES, ESTACIONES, E, MEZCLA, VARIANTES: 6, plantador: (api) => plantador(api) };
})();
