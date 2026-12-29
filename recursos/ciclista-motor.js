/* 6-dic (Carlos: «podemos cambiar los ciclistas con el muñeco mío o el de Susana según esté elegido»): el ciclista de la app vieja (hacerCiclista + la Canyon de recursos/bici.js),
   copiado tal cual con lo que usa por dentro. Quién corre lo dice la app (localStorage 'simulador-usuario', la misma que la app: mismo sitio). */
window.CICLISTA = (function () {
  const USUARIOS = {
    carlos: { nombre: 'Carlos', ftp: 182, colores: { biciCanyon: 0x2f6b47 }, op: { firma: 'KhB', dorsal: '22', barba: true } },
    susana: { nombre: 'Susana', ftp: 100, colores: { maillot: 0xc8a2e8, franja: 0xd4af37, casco: 0xf4f0fa, detalle: 0xd4af37 }, op: { dorsal: '21', pelo: 0x5a3a24, coleta: true, gafas: ['#fff1a8', '#e8b93a', '#b07ad8', '#3d1f5c'] } } };
  let USUARIO = 'carlos'; try { const u = localStorage.getItem('simulador-usuario'); if (u && USUARIOS[u]) USUARIO = u; } catch (e) {}
  const U = USUARIOS[USUARIO], CLAVE = k => USUARIO === 'carlos' ? k : k + '-' + USUARIO, log = t => { (window.C5 || {}).ultimoLog = t; };
  const _rc = new THREE.Vector3(), _rt = new THREE.Vector3(), _rf = new THREE.Vector3(), _rq = new THREE.Vector3(), _rX = new THREE.Vector3(1, 0, 0);
  const cargarScript = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
function hacerCiclista(K = coloresUsuario(), op = U.op || {}){
  const g = new THREE.Group(), M = (c, rugoso = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rugoso, metalness: metal }), V = (x, y, z) => new THREE.Vector3(x, y, z);
  // licra con algo de reflejo, casco y cuadro lacados, piel y tela mates
  const negro = M(0x16191d, 0.45), gris = M(0x9aa4ad, 0.35, 0.6), maillot = licra(K.maillot, 0.66, 0.45), franja = licra(K.franja, 0.6, 0.4), culotte = licra(K.culotte, 0.72, 0.3), piel = pielCon(K.piel), pielP = (() => { const m = pielCon(K.piel); m.map = null; return m; })(), casco = M(K.casco, 0.5), cuadro = M(K.cuadro, 0.3, 0.15), detalle = M(K.detalle, 0.35), blanco = M(0xf4f4f4, 0.7), zapa = M(K.zapatilla, 0.35), guante = M(0x1c1f24, 0.85);
  // pieza torneada a lo largo de un hueso: pts = [[t, radio], …], t de 0 (inicio del hueso) a 1 (final)
  const perfil = (pts, mat, bulto) => { const v = [new THREE.Vector2(0, pts[0][0] - 0.5)].concat(pts.map(([t, r]) => new THREE.Vector2(r, t - 0.5)), [new THREE.Vector2(0, pts[pts.length - 1][0] - 0.5)]);
    const lg = new THREE.LatheGeometry(v, 32);
    if (bulto) { const pos = lg.attributes.position;          // bulto(t) > 0 empuja el lado +z local, < 0 el lado -z
      for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k), r = Math.hypot(x, z) || 1, b = bulto(y + 0.5);
        if (b > 0 && z > 0) pos.setZ(k, z + b * z / r); else if (b < 0 && z < 0) pos.setZ(k, z - b * z / r); }
      lg.computeVertexNormals(); }
    return pieza(lg, mat); };
  const pieza = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const cil = (r, mat, r2) => pieza(new THREE.CylinderGeometry(r, r2 ?? r, 1, 32), mat);
  const esf = (r, mat, p) => { const m = pieza(new THREE.SphereGeometry(r, 28, 20), mat); if (p) m.position.copy(p); return m; };
  const P = { bb: V(0, 0.29, 0), sill: V(0, 0.95, -0.24), dir: V(0, 0.86, 0.42), potencia: V(0, 0.95, 0.52), rTra: V(0, 0.34, -0.48), rDel: V(0, 0.34, 0.56) };
  // ruedas de carretera: cubierta fina, llanta de perfil alto y radios
  const ruedas = [];
  for (const z of [P.rTra.z, P.rDel.z]) { const piv = new THREE.Group(); piv.position.set(0, 0.34, z);
    const cub = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.014, 8, 40), negro); cub.rotation.y = Math.PI / 2; cub.castShadow = true; piv.add(cub);
    const llanta = new THREE.Mesh(new THREE.CylinderGeometry(0.322, 0.322, 0.022, 40, 1, true), negro); llanta.rotation.z = Math.PI / 2; piv.add(llanta);
    const fondo = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.016, 40, 1, true), detalle); fondo.rotation.z = Math.PI / 2; piv.add(fondo);
    for (let r = 0; r < 10; r++) { const ra = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.58, 0.005), gris); ra.rotation.x = r * Math.PI / 10; piv.add(ra); }
    const buje = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 10), gris); buje.rotation.z = Math.PI / 2; piv.add(buje);
    g.add(piv); ruedas.push(piv); }
  // cuadro: tubos gruesos blancos con la vaina y la horquilla en el color de detalle
  for (const [a, b, r] of [[P.bb, P.sill, 0.024], [P.bb, P.dir, 0.03], [V(0, 0.88, -0.18), P.dir, 0.024]]) hueso(cil(r, cuadro), a, b);
  for (const [a, b] of [[P.bb, P.rTra], [V(0, 0.86, -0.17), P.rTra]]) hueso(cil(0.014, detalle), a, b);
  hueso(cil(0.018, detalle), P.dir, P.rDel);
  hueso(cil(0.016, negro), P.sill.clone().add(V(0, -0.1, 0.02)), P.sill.clone().add(V(0, 0.05, -0.01)));   // 21-nov: tija más alta (el culo apoya encima)
  hueso(cil(0.017, negro), P.dir, P.potencia);
  const bidon = cil(0.034, blanco); hueso(bidon, V(0, 0.42, 0.13), V(0, 0.62, 0.25)); g.userData.bidonBici = bidon;
  const sillin = pieza(new THREE.BoxGeometry(0.1, 0.035, 0.26), negro); sillin.position.copy(P.sill).add(V(0, 0.068, -0.03));
  // manillar de carretera: barra, curvas hacia abajo y manetas
  { const barra = pieza(new THREE.CylinderGeometry(0.013, 0.013, 0.42, 10), negro); barra.rotation.z = Math.PI / 2; barra.position.copy(P.potencia);
    for (const x of [-0.21, 0.21]) {
      const curva = pieza(new THREE.TorusGeometry(0.075, 0.013, 6, 14, Math.PI * 1.15), negro); curva.position.set(x, P.potencia.y - 0.075, P.potencia.z + 0.02); curva.rotation.y = Math.PI / 2; curva.rotation.z = Math.PI / 2;
      const maneta = pieza(new THREE.CapsuleGeometry(0.015, 0.045, 4, 12), negro); maneta.rotation.x = Math.PI / 2 - 0.35; maneta.position.set(x, P.potencia.y + 0.015, P.potencia.z + 0.07);   /* 7-dic noche: maneta redondeada con su palanca (antes, un bloque) */ const palanca = pieza(new THREE.CylinderGeometry(0.006, 0.004, 0.09, 8), negro); palanca.position.set(x, P.potencia.y - 0.035, P.potencia.z + 0.1); palanca.rotation.x = 0.25; } }
  const plato = pieza(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 24), gris); plato.rotation.z = Math.PI / 2; plato.position.copy(P.bb).add(V(0.06, 0, 0));
  const nBici = g.children.length;   // lo añadido hasta aquí es la bici dibujada
  // cuerpo: postura agachada de carretera
  const cadera = V(0, 1.09, -0.265), hombro = V(0, 1.345, 0.185);   // 7-dic tarde (Carlos, con fotos de perfil): espalda más plana y codos más doblados   // prueba 21-nov: cadera sobre el sillín, como en la foto   // 19-nov: tronco algo más corto
  // tronco con forma: espalda curva (redondeada arriba, como en la postura real), cintura estrecha y poco profunda, pecho ancho y más hondo
  const ejeT = new THREE.Vector3().subVectors(hombro, cadera).normalize(), qT = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ejeT);
  const ini = cadera.clone().addScaledVector(ejeT, 0.05), lt = ini.distanceTo(hombro), R_ALTO = 0.158, R_BAJO = 0.118;
  const arribaT = V(0, ejeT.z, -ejeT.y);                                                       // perpendicular a la espalda, hacia arriba y atrás
  const enRecta = (t, sube) => ini.clone().lerp(hombro, t).addScaledVector(arribaT, sube);
  const ESPALDA = new THREE.CatmullRomCurve3([ini.clone(), enRecta(0.3, 0.018), enRecta(0.65, 0.036), enRecta(0.88, 0.022), hombro.clone()]);
  // 21-nov: tronco rehecho. Sección plana (no redonda), ancho de hombros y estrecho de cintura; arriba, en vez de una cúpula,
  // la caída del cuello a los hombros (trapecio). radioEn = media anchura; hondo = fondo de la espalda; frente = fondo del pecho.
  const suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, T_CAP = 0.17, W_CIN = 0.112, W_PEC = 0.156, W_HOM = 0.17, W_CUE = 0.056;
  const radioEn = t => t <= 1 ? W_CIN + (W_PEC - W_CIN) * suave(t / 0.7) + (W_HOM - W_PEC) * suave((t - 0.7) / 0.3) + 0.026 * (1 - suave(t / 0.32))
    : (() => { const s = (t - 1) / T_CAP; return s < 0.82 ? W_HOM - (W_HOM - W_CUE) * suave(s / 0.82) : W_CUE * Math.sqrt(Math.max(0, 1 - Math.pow((s - 0.82) / 0.18, 2))); })();
  const hondo = t => t <= 1 ? 0.56 + 0.08 * suave(t) + 0.2 * (1 - suave(t / 0.42)) : (() => { const s = (t - 1) / T_CAP; return (0.64 * W_HOM * Math.pow(1 - suave(s / 0.9), 1.3) + 0.042 * suave(s / 0.9)) / Math.max(1e-3, radioEn(t)); })();
  const frente = t => t <= 1 ? 0.5 + 0.22 * suave(t) : (() => { const s = (t - 1) / T_CAP; return (0.72 * W_HOM * Math.pow(1 - suave(s / 0.9), 0.9) + 0.04 * suave(s / 0.9)) / Math.max(1e-3, radioEn(t)); })();
  const cuadrado = t => 2.15 + 0.5 * suave(t / 0.8) - 0.4 * suave((t - 1) / T_CAP);   // >2: sección más plana por delante y por detrás
  const dchaT = V(-1, 0, 0);
  const marco = t => { const tt = Math.max(0, Math.min(1, t)), c = ESPALDA.getPointAt(tt), tg = ESPALDA.getTangentAt(tt);
    if (t < 0) c.addScaledVector(tg, t * lt); if (t > 1) c.addScaledVector(tg, (t - 1) * lt);
    return { c, tg, fuera: new THREE.Vector3().crossVectors(dchaT, tg).normalize() }; };
  const tubo = (t0, t1, extra, mat) => { const N = Math.max(2, Math.round((t1 - t0) * (op.sencillo ? 14 : 40))), S = op.sencillo ? 16 : 40, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const t = t0 + (t1 - t0) * i / N, { c, fuera } = marco(t), w = radioEn(t), rx = w + extra, rB = w * hondo(t) + extra, rF = w * frente(t) + extra, e = 2 / cuadrado(t);
      for (let k = 0; k <= S; k++) { const a = k / S * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), px = Math.sign(ca) * Math.pow(Math.abs(ca), e), pz = Math.sign(sa) * Math.pow(Math.abs(sa), e);
        const q = c.clone().addScaledVector(dchaT, px * rx).addScaledVector(fuera, pz * (sa > 0 ? rB : rF)); pos.push(q.x, q.y, q.z);
        if (i && k) { const A = (i - 1) * (S + 1) + k - 1, B = A + S + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); } } }
    const gt = new THREE.BufferGeometry(); gt.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gt.setIndex(idx); gt.computeVertexNormals();
    const m = pieza(gt, mat); m.material.side = THREE.DoubleSide; return m; };
  const torso = tubo(0, 1 + T_CAP, 0, maillot);
  { // cremallera por el centro del pecho, hasta el cuello
    const pts = []; for (let k = 0; k <= 24; k++) { const t = 0.42 + (1 + T_CAP * 0.78 - 0.42) * k / 24, { c, fuera } = marco(t); pts.push(c.clone().addScaledVector(fuera, -(radioEn(t) * frente(t) + 0.0025))); }
    pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0032, 6, false), M(0x2a2d33, 0.4, 0.3));
    const tir = pieza(new THREE.BoxGeometry(0.012, 0.004, 0.024), M(0xc9ced4, 0.3, 0.8)); tir.position.copy(pts[24]); tir.quaternion.setFromUnitVectors(V(0, 0, 1), marco(1.1).tg); }
  const banda = K.franjaAncha ? tubo(0.335, 0.455, 0.005, franja) : tubo(0.36, 0.43, 0.004, franja);   // v164: en los bots, más ancha para distinguir el equipo   // 19-nov: franja y culote más bajos
  // parte baja negra (de la franja a la cintura) y culote: recogido sobre el sillín, sin sobresalir como una bola
  const negroM = licra(0x15171a, 0.68, 0.3); tubo(-0.04, 0.36, 0.003, negroM);
  // 21-nov: pelvis de una pieza (cintura, cadera, arranque de los muslos y dos glúteos con su surco), sentada SOBRE el sillín
  // y tapándolo (antes el sillín de la Canyon entraba por debajo y asomaba por detrás). Superficie lisa: unión suave de elipsoides.
  { const elip = (p, c, r) => { const q = [(p.x - c[0]) / r[0], (p.y - c[1]) / r[1], (p.z - c[2]) / r[2]], k = Math.hypot(...q); return (k - 1) * Math.min(...r); };
    const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
    const H = cadera, P = (x, y, z) => [H.x + x, H.y + y, H.z + z], _q = new THREE.Vector3();
    const LINEA = (() => { const t = 0.02, { c, fuera } = marco(t); return { p: c.clone().addScaledVector(fuera, radioEn(t) * hondo(t)), n: fuera.clone() }; })();
    const piezas = [
      [P(0, 0.025, 0.035), [0.122, 0.07, 0.085]],                // cintura y bajo vientre (se funde con el tronco)
      [P(0, 0.035, -0.03), [0.124, 0.07, 0.075]],                // cadera
      [P(0, 0.075, 0.0), [0.114, 0.055, 0.075]],                  // zona lumbar
      [P(0, 0.045, -0.035), [0.13, 0.075, 0.09]],                 // unión cintura-glúteos (sin escalón ni esquinas)
      [P(0.084, -0.01, 0.012), [0.062, 0.058, 0.066]],           // arranque del muslo derecho (más pequeño: lo cubre el muslo)
      [P(-0.084, -0.01, 0.012), [0.062, 0.058, 0.066]]];         // arranque del muslo izquierdo
    const sdf = p => { let d = 1e9; for (const [c, r] of piezas) d = smin(d, elip(p, c, r), 0.035);
      // surco entre los glúteos, suave
      const sx = Math.abs(p.x - H.x), atras = H.z - 0.05 - p.z; if (atras > 0) d += 0.006 * Math.exp(-Math.pow(sx / 0.012, 2)) * Math.min(1, atras / 0.05);
      // 21-nov (Carlos: «eso no tiene sentido»): nada puede asomar por encima de la línea de la espalda; la espalda baja recta
      // hasta el sillín y el glúteo es solo el final redondeado de esa línea
      const dp = _q.copy(p).sub(LINEA.p).dot(LINEA.n); d = -smin(-d, -(dp + 0.01), 0.045);
      return d; };
    const centro = V(H.x, H.y + 0.01, H.z - 0.02), NU = op.sencillo ? 20 : 72, NV = op.sencillo ? 12 : 48, pos = [], idx = [], dir = new THREE.Vector3(), q = new THREE.Vector3();
    for (let j = 0; j <= NV; j++) { const th = j / NV * Math.PI;
      for (let i = 0; i <= NU; i++) { const ph = i / NU * Math.PI * 2; dir.set(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
        let lo = 0, hi = 0.3; for (let it = 0; it < 22; it++) { const m = (lo + hi) / 2; q.copy(centro).addScaledVector(dir, m); if (sdf(q) < 0) lo = m; else hi = m; }
        q.copy(centro).addScaledVector(dir, lo); pos.push(q.x, q.y, q.z);
        if (i && j) { const A = (j - 1) * (NU + 1) + i - 1, B = A + NU + 1; idx.push(A, B, A + 1, A + 1, B, B + 1); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const pelvis = pieza(geo, culotte); pelvis.material.side = THREE.DoubleSide; }
  // espalda del maillot: firma «KhB» encima de la franja y dorsal «22» debajo
  { const rotulo = (texto, fuente, ancho, alto, donde) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * alto / ancho); const x = c.getContext('2d');
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = fuente; x.lineWidth = 14; x.strokeStyle = '#' + new THREE.Color(K.franja).getHexString();
      x.strokeText(texto, 256, c.height / 2); x.fillStyle = '#ffffff'; x.fillText(texto, 256, c.height / 2);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const m = new THREE.Mesh(curvar(new THREE.PlaneGeometry(ancho, alto, 32, 4), donde), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      const { c: cc, tg, fuera } = marco(donde);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dchaT, tg, fuera));
      m.position.copy(cc); g.add(m); };
    // 21-nov: el rótulo se curva siguiendo la espalda (más grande ya no cabe plano)
    function curvar(geo, t){ const rx = radioEn(t) + 0.006, rd = radioEn(t) * hondo(t) + 0.006, rr = (rx + rd) / 2, p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), f = x / rr; p.setX(k, rx * Math.sin(f)); p.setZ(k, rd * Math.cos(f)); } geo.computeVertexNormals(); return geo; }
    if (op.firma) rotulo(op.firma, 'italic bold 170px "Segoe Script", "Brush Script MT", cursive', 0.26, 0.115, 0.85);
    if (op.dorsal) rotulo(op.dorsal, 'bold 230px "Arial Black", Arial, sans-serif', 0.26, 0.155, 0.575); }
  // cabeza con forma: algo más alta que ancha, nuca con volumen, mandíbula que se estrecha y barbilla
  const RCAB = 0.105;
  const jawEn = dy => dy < -0.15 ? Math.pow(Math.min(1, (-dy - 0.15) / 0.85), 1.4) : 0;
  const ALARGA = 1.09, altoCab = dy => RCAB * 1.1 * (dy < 0 ? ALARGA : 1);   // 21-nov: cara más alargada (solo de los ojos hacia abajo)
  // 21-nov (fotos de Carlos): cabeza más estrecha (~16 cm), mandíbula que aguanta el ancho y se cierra en una barbilla marcada,
  // y algo hundido bajo los pómulos (sin mofletes)
  const anchoX = dy => { const t = dy < -0.15 ? Math.min(1, (-dy - 0.15) / 0.85) : 0, hueco = Math.exp(-Math.pow((dy + 0.3) / 0.14, 2));
    return 0.8 * (1 - 0.1 * t - 0.5 * t * t * t) * (1 - 0.05 * hueco); };
  const formaCab = (dx, dy, dz, k = 1) => { const j = jawEn(dy), sx = anchoX(dy), sz = dz < 0 ? 1.1 : 0.97 - 0.01 * j;   // 19-nov: mandíbula menos metida
    const barb = dz > 0 && dy < -0.45 ? 0.013 * Math.min(1, (-dy - 0.45) / 0.3) * dz : 0;   // 21-nov (Carlos: «barbilla muy prominente»): 0,032 → 0,013
    const q = V(dx * RCAB * sx, dy * altoCab(dy), dz * RCAB * sz + barb);
    // 21-nov: bajo la barbilla, línea que sube hacia el cuello algo metida hacia dentro (antes hacía papada)
    if (dy < -0.3 && q.z < 0.07) { const zB = 0.07, zC = -0.07, u = Math.max(0, Math.min(1, (zB - q.z) / (zB - zC))), yB = -altoCab(-1) * 0.93;
      const linea = yB + (zB - q.z) * 0.62 + 0.007 * Math.sin(Math.PI * u); if (q.y < linea) q.y = linea + (q.y - linea) * 0.08; }
    return q.multiplyScalar(k); };
  // 21-nov: nariz y labios esculpidos en la propia cabeza (dx, dy: dirección normalizada; lo devuelto, metros hacia delante)
  const campana = (u) => { u = Math.abs(u); return u >= 1 ? 0 : Math.pow(1 - u * u, 2); };
  const rostro = (dx, dy, dz) => { if (dz < 0.5) return 0; let h = 0;
    // nariz: tabique fino que arranca entre los ojos y crece hasta una punta redondeada; aletas a los lados
    const sN = (0.1 - dy) / 0.32;                                                     // 0 entre los ojos, 1 en la punta
    if (sN > -0.15 && sN < 1.3) { const alto = sN <= 1 ? 0.0025 + 0.0175 * Math.pow(Math.max(0, sN), 1.6) : 0.02 * campana((sN - 1) / 0.32),
        ancho = 0.055 + 0.055 * Math.max(0, Math.min(1, sN)) + (sN > 0.85 ? 0.03 * campana((sN - 1) / 0.2) : 0);
      h += alto * campana(dx / ancho) * (sN < 0 ? campana(-sN / 0.15) : 1); }
    for (const s of [-1, 1]) h += 0.0055 * campana(Math.hypot((dx - 0.125 * s) / 0.07, (dy + 0.245) / 0.06));   // aletas
    h -= 0.0012 * campana(Math.hypot(dx / 0.16, (dy + 0.285) / 0.025));                                               // hueco bajo la nariz
    // labios: el de arriba con su «arco», el de abajo más carnoso; la línea de la boca hundida
    const anchoB = 0.3, uB = Math.abs(dx) / anchoB;
    if (uB < 1.15) { const lado = campana(Math.min(1, uB));
      h += 0.004 * lado * campana(Math.abs(dy + 0.372) / 0.05);                                                    // labio superior
      h += 0.0055 * lado * campana(Math.abs(dy + 0.445) / 0.055);                                                  // labio inferior
      h -= 0.0028 * campana(uB / 1.1) * campana(Math.abs(dy + 0.405) / 0.018);                                    // comisura
      h += 0.0018 * campana(Math.abs(dx) / 0.05) * campana(Math.abs(dy + 0.33) / 0.035) * 0;                       // (filtrum: sin relieve)
    }
    return h * Math.min(1, (dz - 0.5) / 0.25); };
  const colorRostro = (dx, dy, dz) => { if (dz < 0.6) return 1; const u = Math.abs(dx) / 0.29; if (u >= 1) return 1;
    const forma = Math.pow(1 - u * u, 0.55), arco = 0.008 * campana((Math.abs(dx) - 0.05) / 0.055) - 0.006 * campana(dx / 0.025);   // almendra y arco de Cupido
    const linea = -0.405 + 0.006 * u * u;                                             // comisuras algo más altas: gesto neutro
    if (Math.abs(dy - linea) < 0.0075 * (0.5 + 0.5 * forma) && u < 0.97) return 2;
    if (dy > linea && dy < linea + 0.05 * forma + arco) return 3;
    if (dy < linea && dy > linea - 0.062 * forma) return 3;
    return 1; };
  const deformarCab = (geo, k = 1) => { const pos = geo.attributes.position, d = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { d.fromBufferAttribute(pos, i).normalize(); const q = formaCab(d.x, d.y, d.z, k); pos.setXYZ(i, q.x, q.y, q.z); }
    geo.computeVertexNormals(); return geo; };
  const zCara = (x, y) => { const dy = Math.max(-0.99, Math.min(0.99, y / altoCab(y))), dx = x / (RCAB * anchoX(dy));
    return formaCab(dx, dy, Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy))).z; };   // superficie de la cara en (x, y)
  const cabeza = (() => { if (op.sencillo) return pieza(deformarCab(new THREE.SphereGeometry(RCAB, 36, 26)), piel);
    const geo = new THREE.SphereGeometry(RCAB, 200, 150), pos = geo.attributes.position, d = new THREE.Vector3(), col = [], cP = new THREE.Color(1, 1, 1), cL = new THREE.Color(0.82, 0.58, 0.55), cB = new THREE.Color(0.5, 0.3, 0.28);
    for (let i = 0; i < pos.count; i++) { d.fromBufferAttribute(pos, i).normalize(); const q = formaCab(d.x, d.y, d.z); q.z += rostro(d.x, d.y, d.z); pos.setXYZ(i, q.x, q.y, q.z);
      const k = colorRostro(d.x, d.y, d.z), c = k === 3 ? cL : k === 2 ? cB : cP; col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const mat = piel.clone(); mat.vertexColors = true; if (op.barba) mat.map = texturaBarba(colorRostro); return pieza(geo, mat); })(); cabeza.position.copy(hombro).add(V(0, 0.13, 0.15));   /* 7-dic tarde: cabeza algo más baja y adelantada, como en las fotos */   // 21-nov (Carlos: «el cuello es muy largo»): 2,5 cm más abajo
  g.userData.boca = cabeza.position.clone().add(V(-0.03, -0.075, 0.1));   /* v247: a dónde va la mano al comer */
  hueso(perfil([[0, 0.05], [0.25, 0.046], [0.6, 0.041], [1, 0.038]], pielP),   /* 7-dic noche: cuello algo más fino arriba */ hombro.clone().add(V(0, -0.02, -0.01)), cabeza.position.clone().add(V(0, -0.02, -0.03)));   // 21-nov: cuello de un solo tubo (sin la bola de antes)
  g.add(hacerCasco(K, cabeza.position, op.sencillo));
  { // correas: de delante y de detrás de la oreja, se juntan bajo la oreja y bajan a la barbilla
    const C0 = cabeza.position, correa = M(0x1a1c20, 0.8);
    /* 7-dic tarde (Carlos: «ajustar a la cara la correa del casco, que quede pegada a la piel y al casco por arriba»): cada punto de la correa se lleva a la piel (rayo hacia el centro de la cabeza) y se separa 4 mm */
    cabeza.updateMatrixWorld(true); const RC = new THREE.Raycaster(), piel3 = (P) => { const d = new THREE.Vector3().subVectors(P, C0); d.y = 0; d.normalize(); RC.set(C0.clone().addScaledVector(d, 0.3).setY(P.y), d.clone().negate()); const h = RC.intersectObject(cabeza, false)[0]; return h ? h.point.clone().addScaledVector(d, 0.0045) : P; };
    const correaPegada = (A, B, extremos) => { const pts = []; for (let t = 0; t <= 1.0001; t += 1 / 12) { const P = A.clone().lerp(B, t); pts.push((t === 0 && extremos === 'arriba') ? P : piel3(P)); } pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0032, 6, false), correa); };
    for (const s of [-1, 1]) { const bajo = piel3(C0.clone().add(V(0.084 * s, -0.05, 0.015))), barbilla = piel3(C0.clone().add(V(0.033 * s, -0.112, 0.05)));
      correaPegada(C0.clone().add(V(0.09 * s, 0.03, 0.045)), bajo, 'arriba'); correaPegada(C0.clone().add(V(0.088 * s, 0.02, -0.045)), bajo, 'arriba'); correaPegada(bajo, barbilla); }
    correaPegada(piel3(C0.clone().add(V(-0.033, -0.112, 0.05))), piel3(C0.clone().add(V(0.033, -0.112, 0.05)))); }
  // cara: ojos, cejas, nariz, boca y orejas; pelo castaño asomando bajo el casco; gafas subidas encima del casco
  if (!op.sencillo) { const C = cabeza.position, pelo = M(op.pelo || 0x4a3222), ojoB = M(0xf6f3ee), pupila = M(0x2b2420), labio = M(0x9c4a42), cejaM = M(0x3b2a1e);
    const cara = (geo, mat, x, y, z) => { const o = pieza(geo, mat); o.position.set(C.x + x, C.y + y, C.z + z); return o; };
    for (const s of [-1, 1]) {
      if (op.sinGafas) { const ojo = cara(new THREE.SphereGeometry(0.017, 12, 8), ojoB, 0.036 * s, 0.012, zCara(0.036, 0.012) - 0.012); ojo.scale.set(1, 0.75, 0.6);
        cara(new THREE.SphereGeometry(0.0085, 10, 8), pupila, 0.036 * s, 0.011, zCara(0.036, 0.011) - 0.004); }   // con gafas espejadas no se ven
      const ceja = cara(new THREE.BoxGeometry(0.03, 0.006, 0.008), cejaM, 0.037 * s, 0.033, zCara(0.037, 0.033) - 0.002); ceja.rotation.z = -0.15 * s;
      const oreja = cara(new THREE.SphereGeometry(0.022, 10, 8), piel, 0.084 * s, 0.0, -0.008); oreja.scale.set(0.45, 1.05, 0.75); }
    // nariz discreta: tabique, punta redondeada y aletas
    const elip = (rx, ry, rz) => { const e = new THREE.SphereGeometry(0.5, 14, 10); e.scale(rx, ry, rz); return e; };
    // pelo: casquete trasero y patillas, un poco mayor que la cabeza
    const nuca = cara(deformarCab(new THREE.SphereGeometry(0.111, 20, 12, Math.PI * 1.02, Math.PI * 0.96, Math.PI * 0.28, Math.PI * 0.4), 1.055), pelo, 0, 0.0, -0.004); nuca.material.side = THREE.DoubleSide;
    for (const s of [-1, 1]) cara(new THREE.BoxGeometry(0.006, op.coleta ? 0.06 : 0.03, 0.016), pelo, 0.077 * s, op.coleta ? 0.005 : 0.025, 0.03);
    if (op.coleta) { // coleta saliendo por debajo del casco, cayendo hacia la espalda
      const nudo = cara(new THREE.SphereGeometry(0.038, 12, 10), pelo, 0, 0.0, -0.125);
      const co = cara(new THREE.SphereGeometry(0.05, 12, 10), pelo, 0, -0.05, -0.175); co.scale.set(0.8, 2.0, 0.8); co.rotation.x = -1.0; }
    // gafas de pantalla envolvente: un solo cristal curvo espejado (degradado de color), montura fina arriba y patillas a las orejas
    { const montura = M(0x121417, 0.4), R = 0.108, ALTO = 0.047, ABRE = 2.0, Y = C.y + 0.012;
      const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 64);
      const tono = op.gafas || ['#ffcf4a', '#ff6a1f', '#c8102e', '#5a0a1a'];
      tono.forEach((t, k) => gr.addColorStop(k / (tono.length - 1), t)); x.fillStyle = gr; x.fillRect(0, 0, 8, 64);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const cristal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.12, metalness: 0.55, side: THREE.DoubleSide });
      const lente = new THREE.CylinderGeometry(R, R * 0.93, ALTO, 48, 10, true, -ABRE / 2, ABRE);   // algo cerrada por abajo, como la pantalla real
      { const pos = lente.attributes.position;        // borde inferior con la escotadura de la nariz
        /* 7-dic tarde (Carlos: «el cristal redondearlo en las esquinas de abajo y pegadas a la nariz»): esquinas de abajo redondeadas y escotadura más honda y ancha, apoyada en la nariz */
        const RE = 0.5;   // radio de la esquina, en radianes del arco
        for (let k = 0; k < pos.count; k++) { const vx = pos.getX(k), vz = pos.getZ(k), vy = pos.getY(k), a = Math.atan2(vx, vz), f = -vy / (ALTO / 2); if (vy >= 0) continue; let sube = 0;
          const u = Math.max(0, 1 - (ABRE / 2 - Math.abs(a)) / RE); if (u > 0) sube = Math.max(sube, ALTO * 0.6 * (1 - Math.sqrt(Math.max(0, 1 - u * u))));
          if (Math.abs(vx) < 0.03) sube = Math.max(sube, (0.03 - Math.abs(vx)) * 1.1);
          pos.setY(k, vy + sube * f); }
        lente.computeVertexNormals(); }
      const l = new THREE.Mesh(lente, cristal); l.position.set(C.x, Y, C.z); l.castShadow = true; g.add(l);
      const arco = []; for (let k = 0; k <= 24; k++) { const a = -ABRE / 2 + k / 24 * ABRE; arco.push(V(C.x + Math.sin(a) * (R + 0.002), Y + ALTO / 2, C.z + Math.cos(a) * (R + 0.002))); }
      pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arco), 30, 0.0035, 6, false), montura);
      for (const s of [-1, 1]) { const a = s * ABRE / 2, ext = V(C.x + Math.sin(a) * R, Y + ALTO / 2 - 0.004, C.z + Math.cos(a) * R);
        hueso(cil(0.0028, montura), ext, V(C.x + 0.087 * s, C.y + 0.018, C.z - 0.035)); } } }   // fin de la cara
  // brazos hasta las manetas, con codos algo flexionados
  // manos agarradas a las manetas: palma encima, cuatro dedos rodeando la maneta por fuera y pulgar por dentro
  const MANETA = V(0.218, 0.955, 0.585);   // centro de la maneta (coincide con la Canyon y con la bici dibujada)
  // 21-nov: mano rehecha sobre la maneta de la Canyon (medida: 3 cm de ancho, arriba a ~2 cm del centro, palanca por delante).
  // Guante sin dedos con palma y dorso de verdad; cuatro dedos de largo real que rodean la maneta por fuera y por debajo; pulgar por dentro.
  const manoAgarrada = s => { const m = new THREE.Group(); m.position.set(MANETA.x * s, MANETA.y, MANETA.z);
    const L = (x, y, z) => V((x - MANETA.x) * s, y - MANETA.y, z - MANETA.z);             // de coordenadas del lado derecho al grupo de la mano
    const colorUna = M(0xe6b9a6, 0.35);
    // dedo: tubo de grosor variable a lo largo de una curva; el primer tramo va dentro del guante
    const dedo = (pts, r0, r1, guanteHasta) => { const curva = new THREE.CatmullRomCurve3(pts.map(p => L(...p))), N = op.sencillo ? 7 : 18, S = op.sencillo ? 6 : 12;
      const hazTramo = (t0, t1, extra, mat) => { const pos = [], idx = [], n = Math.max(2, Math.round(N * (t1 - t0)));
        for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, c = curva.getPointAt(t), tg = curva.getTangentAt(t), a = new THREE.Vector3(0, 1, 0);
          if (Math.abs(a.dot(tg)) > 0.9) a.set(1, 0, 0); const u = new THREE.Vector3().crossVectors(tg, a).normalize(), w = new THREE.Vector3().crossVectors(tg, u);
          const r = (r0 + (r1 - r0) * t) * (1 - 0.1 * Math.sin(Math.PI * Math.min(1, t / 0.7) * 2) ** 2) + extra;     // se afina en las articulaciones
          for (let k = 0; k <= S; k++) { const f = k / S * Math.PI * 2, q = c.clone().addScaledVector(u, Math.cos(f) * r).addScaledVector(w, Math.sin(f) * r * 0.9); pos.push(q.x, q.y, q.z);
            if (i && k) { const A = (i - 1) * (S + 1) + k - 1, B = A + S + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); } } }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const o = new THREE.Mesh(geo, mat); o.castShadow = true; m.add(o); return o; };
      hazTramo(0, 1, 0, piel); hazTramo(0, guanteHasta, 0.0014, guante);
      const punta = new THREE.Mesh(new THREE.SphereGeometry(r1, op.sencillo ? 6 : 12, op.sencillo ? 4 : 8), piel); punta.position.copy(curva.getPointAt(1)); m.add(punta);
      // uña: lámina pequeña en el dorso de la última falange
      const tU = 0.9, cU = curva.getPointAt(tU), tgU = curva.getTangentAt(tU), fuera = cU.clone().sub(L(0.22, 0.945, pts[0][2])).normalize();
      const un = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), colorUna); un.scale.set(r1 * 0.85, r1 * 0.85, r1 * 1.3); un.position.copy(cU).addScaledVector(fuera, r1 * 0.55);
      un.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tgU); if (!op.sencillo) m.add(un); };
    // vuelta alrededor de la maneta: elipse centrada en el cuerpo de la maneta, de arriba-fuera a abajo-dentro
    const vuelta = (z, desde, hasta, rx, ry, cy, n = 5) => { const P = []; for (let i = 0; i < n; i++) { const a = (desde + (hasta - desde) * i / (n - 1)) * Math.PI / 180;
      P.push([0.22 + Math.cos(a) * rx, cy + Math.sin(a) * ry, z + (i / (n - 1)) * 0.006]); } return P; };
    const DEDOS = [ // z, ángulo final (cuánto rodea), radio base, radio punta, centro y alto de la vuelta en ese punto
      [0.603, -100, 0.0082, 0.007, 0.956, 0.035], [0.585, -108, 0.0086, 0.0072, 0.953, 0.034], [0.567, -100, 0.0082, 0.0069, 0.948, 0.031], [0.549, -80, 0.0073, 0.0063, 0.947, 0.029]];
    for (const [z, fin, r0, r1, cy, ry] of DEDOS) dedo([[0.227, 0.986, z - 0.003]].concat(vuelta(z, 55, fin, 0.0235, ry, cy, 6)), r0, r1, 0.3);
    // dorso y palma del guante: una pieza con forma (más ancha en los nudillos, más estrecha hacia la muñeca)
    { const geo = new THREE.SphereGeometry(1, op.sencillo ? 12 : 28, op.sencillo ? 8 : 18), pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ancho = 0.024 + 0.006 * (z + 1) / 2;
        pos.setXYZ(i, x * ancho, y * (y > 0 ? 0.016 : 0.012), z * 0.047); }
      geo.computeVertexNormals(); const dorso = new THREE.Mesh(geo, guante); dorso.castShadow = true;
      dorso.position.copy(L(0.218, 0.988, 0.562)); dorso.rotation.set(-0.08, 0.12 * s, -0.35 * s); m.add(dorso);
    }
    // pulgar por dentro de la maneta, hacia delante
    dedo([[0.204, 0.982, 0.538], [0.196, 0.97, 0.556], [0.197, 0.958, 0.576], [0.201, 0.952, 0.592]], 0.0108, 0.0088, 0.45);
    g.add(m); return m; };
  const codoHaciaCuerpo = (h, mano, L1, L2, x) => { const d = new THREE.Vector3().subVectors(mano, h); let D = d.length(); d.normalize(); D = Math.min(D, L1 + L2 - 0.005);
    const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), alto = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const perp = V(0, -d.z, d.y).normalize().multiplyScalar(0.85).add(V(0.42 * Math.sign(x || 1), 0, 0)); perp.addScaledVector(d, -perp.dot(d)).normalize();   // 7-dic noche (Carlos: la rodilla casi toca el antebrazo): el codo se abre hacia fuera además de bajar
    return h.clone().addScaledVector(d, a).addScaledVector(perp, alto).add(V(0.035 * x, 0, 0)); };
  for (const x of [-1, 1]) { const h = V(0.165 * x, hombro.y - 0.01, hombro.z - 0.02), mano = V(0.214 * x, 0.99, 0.54), codo = codoHaciaCuerpo(h, mano, 0.3, 0.285, x), n0 = g.children.length; let n1 = n0;
    const h0 = h.clone().addScaledVector(new THREE.Vector3().subVectors(codo, h).normalize(), -0.04).add(V(-0.02 * x, 0, 0));   // 21-nov: la manga nace dentro del tronco (sin bola de hombro)
                           // brazo
    hueso(perfil([[0.15, 0.04], [0.55, 0.039], [1, 0.032]], piel), h0, codo);   // brazo, mismo eje que la manga
    hueso(perfil([[0, 0.036], [0.1, 0.047], [0.22, 0.047], [0.58, 0.0415], [0.63, 0.041]], maillot,   /* 7-dic noche: manga más ceñida, sin escalón */ t => -0.006 * Math.exp(-Math.pow((t - 0.2) / 0.12, 2))), h0, codo);                   // manga hasta medio brazo
    hueso(perfil([[0.6, 0.0422], [0.66, 0.0415]], franja), h0, codo);                             // ribete de la manga
    n1 = g.children.length;
    esf(0.032, piel, codo); hueso(perfil([[0, 0.031], [0.16, 0.0385], [0.36, 0.0365], [0.66, 0.028], [0.88, 0.0232], [1, 0.0228]], piel), codo, mano);   // antebrazo
    hueso(perfil([[0.86, 0.0252], [1, 0.0258]], guante), codo, mano); hueso(perfil([[0.89, 0.0262], [0.95, 0.0262]], M(0x3a3d42, 0.7)), codo, mano);   // puño del guante y velcro
    esf(0.026, guante, mano); manoAgarrada(x);   // 21-nov: también los bots
    /* v247 (Carlos: «el muñeco hace el gesto de llevar mano a la boca al comer barrita, tomar gel o beber agua»): el brazo derecho pasa a tener hombro y codo que se mueven */
    if (x === -1) { const arriba = g.children.slice(n0, n1), abajo = g.children.slice(n1), piv = new THREE.Group(), pivA = new THREE.Group(); piv.position.copy(h); pivA.position.copy(codo).sub(h); piv.add(pivA);
      for (const c of arriba) { c.position.sub(h); piv.add(c); } for (const c of abajo) { c.position.sub(codo); pivA.add(c); } g.add(piv);
      /* v249 (Carlos: «para beber podríamos poner un bidón en la mano»): bidón en la mano derecha, oculto salvo al beber */
      const bm = new THREE.Group(), cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.2, 20), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })), tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: 0.6 }));
      tapa.position.y = 0.125; bm.add(cuerpo, tapa); const franjaB = new THREE.Mesh(new THREE.CylinderGeometry(0.0365, 0.0365, 0.03, 20), new THREE.MeshStandardMaterial({ color: K.franja, roughness: 0.5 })); franjaB.position.y = 0.03; bm.add(franjaB);
      bm.position.copy(mano).sub(codo).add(V(0.0, 0.02, 0.0)); bm.rotation.x = -1.1; bm.visible = false; pivA.add(bm);
      g.userData.brazoComer = { piv, pivA, h: h.clone(), codo: codo.clone(), mano: mano.clone(), boca: null, f: 0, bidon: bm }; } }
  // zapatilla de carretera: cuerpo (talón y empeine), puntera más estrecha y redondeada, y suela fina
  const suelaM = M(0x3a3d42);
  const zapatilla = () => { const z = new THREE.Group();
    // silueta de perfil (z hacia la punta, y hacia arriba), extruida a lo ancho y estrechada hacia la punta
    const sp = new THREE.Shape(); sp.moveTo(-0.122, -0.03);
    sp.bezierCurveTo(-0.136, -0.01, -0.138, 0.04, -0.12, 0.072);       // talón alto que recoge el tobillo
    sp.bezierCurveTo(-0.1, 0.078, -0.07, 0.074, -0.05, 0.062); sp.bezierCurveTo(-0.03, 0.05, -0.01, 0.04, 0.0, 0.034);   // boca alrededor del tobillo y empeine
    sp.bezierCurveTo(0.05, 0.022, 0.095, 0.01, 0.122, -0.004);          // empeine hacia la punta
    sp.bezierCurveTo(0.138, -0.01, 0.136, -0.026, 0.116, -0.03);         // punta afilada
    sp.lineTo(-0.122, -0.03);
    const gz = new THREE.ExtrudeGeometry(sp, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.007, bevelSegments: 3, curveSegments: 10 });
    gz.translate(0, 0, -0.025); gz.rotateY(-Math.PI / 2);
    { const pos = gz.attributes.position; for (let k = 0; k < pos.count; k++) { const zz = pos.getZ(k), f = zz > 0.02 ? 1 - Math.min(0.45, (zz - 0.02) * 4.2) : 1; pos.setX(k, pos.getX(k) * f); } gz.computeVertexNormals(); }
    const cuerpo = new THREE.Mesh(gz, zapa);
    const sg = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.125, -0.042); s.lineTo(0.112, -0.042); s.bezierCurveTo(0.126, -0.04, 0.126, -0.03, 0.112, -0.028); s.lineTo(-0.125, -0.028); s.lineTo(-0.125, -0.042); return s; })(),
      { depth: 0.056, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    sg.translate(0, 0, -0.028); sg.rotateY(-Math.PI / 2);
    { const pos = sg.attributes.position; for (let k = 0; k < pos.count; k++) { const zz = pos.getZ(k), f = zz > 0.02 ? 1 - Math.min(0.42, (zz - 0.02) * 4.0) : 1; pos.setX(k, pos.getX(k) * f); } sg.computeVertexNormals(); }
    const suela = new THREE.Mesh(sg, suelaM);
    const tira = M(0x5c626b, 0.5), rueda = M(0xe8ebee, 0.3, 0.3);
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.006, 0.022), tira); t1.position.set(0, 0.047, 0.03); t1.rotation.x = 0.22; t1.scale.set(1.05, 1, 1);   // tira delantera
    const boa = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.01, 16), rueda); boa.position.set(0.024, 0.069, -0.03); boa.rotation.x = 0.2;  // rueda de cierre
    const cala = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.05), M(0x5a5f66, 0.6)); cala.position.set(0, -0.048, 0.04);
    // 21-nov: dos franjas blancas finas a lo largo del costado (diseño propio), siguiendo la silueta de la zapatilla
    const franjas = []; for (const s of [-1, 1]) for (const [y0, dy] of [[-0.012, 0], [0.0, 0.0]].slice(0, 1).concat([[0.004, 0]])) {
      const pts = []; for (let k = 0; k <= 14; k++) { const zz = -0.115 + k / 14 * 0.225, alto = y0 - 0.004 * Math.pow((zz - 0.0) / 0.12, 2);
        const ancho = 0.033 * (zz > 0.02 ? 1 - Math.min(0.45, (zz - 0.02) * 4.2) : 1) + 0.0035; pts.push(V(s * ancho, alto, zz)); }
      const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), op.sencillo ? 10 : 28, 0.0026, op.sencillo ? 3 : 5, false), blanco); franjas.push(t); }
    for (const o of [cuerpo, suela, t1, boa, cala, ...franjas]) { o.castShadow = true; z.add(o); }
    z.scale.set(0.92, 1, 0.85);   // 21-nov: zapatilla más corta y algo más estrecha, a juego con el tobillo
    g.add(z); return z; };
  // rodilla: una sola pieza de piel que une muslo y pierna doblándose (se recalcula en posarPiernas), sin juntas visibles
  const rodillaPiel = mat => { const N = 14, S = 32, pos = new Float32Array((N + 1) * (S + 1) * 3), idx = [];
    for (let i = 1; i <= N; i++) for (let k = 1; k <= S; k++) { const A = (i - 1) * (S + 1) + k - 1, B = A + S + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setIndex(idx);
    const m = pieza(gg, mat); m.frustumCulled = false; m.userData.barrido = { N, S }; return m; };
  // piernas (se mueven en posarPiernas)
  const piernas = [-1, 1].map(lado => ({ lado, x: 0.088 * lado, muslo: perfil([[-0.12, 0.0], [-0.1177, 0.0247], [-0.1109, 0.0409], [-0.0998, 0.0541], [-0.0849, 0.0648], [-0.0667, 0.0731], [-0.0459, 0.0792], [-0.0234, 0.0828], [0.0, 0.084], [0.12, 0.084], [0.26, 0.079], [0.42, 0.073], [0.62, 0.064], [0.78, 0.0575], [0.8, 0.0572]], culotte, t => 0.014 * Math.exp(-Math.pow((t - 0.15) / 0.15, 2))),   // 21-nov: el muslo nace por detrás de la cadera y forma el glúteo (gira con la pierna, sin costuras)   // 21-nov: se estrecha hacia la rodilla (antes un tubo)   // 19-nov: muslos más finos y más juntos (desde detrás salían dos bultos)
    musloPiel: perfil([[0.77, 0.057], [0.86, 0.0548]], pielP), rodilla: rodillaPiel(pielP),
    tibia: perfil([[0.0, 0.036], [0.07, 0.0499], [0.12, 0.0503], [0.22, 0.0515], [0.34, 0.0505], [0.48, 0.042], [0.64, 0.031], [0.8, 0.0245], [0.9, 0.0228], [1, 0.0232]], pielP, t => 0.034 * Math.exp(-Math.pow((t - 0.31) / 0.15, 2)) * Math.min(1, Math.max(0, (t - 0.1) / 0.14)) ** 2),   // 21-nov: el gemelo nace suave desde la rodilla (sin escalón)   // 21-nov: más gemelo, tobillo fino
    calcetin: cil(0.0252, blanco, 0.029), pie: zapatilla(), biela: pieza(new THREE.BoxGeometry(0.02, 1, 0.03), gris) }));
  g.userData = Object.assign(g.userData || {}, { ruedas, piernas, cadera, bb: P.bb, giro: 0, biciDibujada: g.children.slice(0, nBici) });   /* v247: sin borrar el brazo y la boca puestos antes */
  posarPiernas(g);
  return g;
}
async function conCanyon(g, Kc){
  { const KK = Kc || coloresUsuario(), PB = BICIS[KK.bici || biciDe(USUARIO)]; if (PB && PB.modelo === 'clasica') try { return await conClasica(g, PB); } catch(e) { log('3D: bici clásica: ' + e.message + '; va la Canyon'); } }
  const R = window.RECURSOS_SIM && RECURSOS_SIM.bici; if (!R || typeof GLTFLoaderSim === 'undefined') return g;
  try {
    const gl = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64aBuffer(R.glb), '', ok, mal));
    const m = gl.scene, env = new THREE.Group(); env.add(m);
    const hueso = n => { let b = null; m.traverse(o => { if (!b && o.isBone && o.name.startsWith(n)) b = o; }); return b; };
    const bR = hueso('Back_Wheel'), bF = hueso('Front_Wheel'), bC = hueso('ChainRing');
    if (!bR || !bF) throw new Error('la bici no trae los huesos de las ruedas');
    const W = o => { env.updateMatrixWorld(true); return o.getWorldPosition(new THREE.Vector3()); };
    let pR = W(bR), pF = W(bF); const bH = hueso('Handle'), pH = bH ? W(bH) : pR.clone().add(new THREE.Vector3(0, 1, 0));
    // base de la bici: adelante (rueda trasera → delantera) y arriba (hacia el manillar), llevadas a +z y +y
    const f = new THREE.Vector3().subVectors(pF, pR), largo = f.length(); f.normalize();
    const up = new THREE.Vector3().subVectors(pH, pR.clone().add(pF).multiplyScalar(0.5)); up.addScaledVector(f, -up.dot(f)).normalize();
    const der = new THREE.Vector3().crossVectors(up, f).normalize();
    env.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(der, up, f).transpose()); env.scale.setScalar(1.04 / largo);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.isSkinnedMesh) { o.skeleton.update(); o.boundingBox = null; } } });
    // 21-nov: color del cuadro por usuario (Carlos: el verde de «Menú» de la app; Susana sigue rosa). El rosa va en los colores de vértice.
    { const K = Kc || coloresUsuario(); try { pintarBici(m, BICIS[K.bici || biciDe(USUARIO)] || BICIS.mia, K); } catch(e) { log('3D: pintura de la bici: ' + e.message); } }   /* 21-nov: color del cuadro por usuario; v359: pinturas a elegir */
    env.updateMatrixWorld(true); const caja = new THREE.Box3().setFromObject(env); pR = W(bR);
    env.position.set(-pR.x, -caja.min.y, -0.48 - pR.z); env.updateMatrixWorld(true);
    g.add(env); g.userData.biciEnv = env;
    const u = g.userData; for (const o of u.biciDibujada) o.visible = false; for (const p of u.piernas) p.biela.visible = false;
    if (bC) { const c = W(bC); u.bb = new THREE.Vector3(0, c.y, c.z);
      // biela y ángulo de partida: el pedal del lado x>0 manda (en posarPiernas ese lado usa el ángulo «giro»)
      const pedales = [hueso('RightPeddle'), hueso('LeftPeddle')].filter(Boolean).map(b => W(b));
      const p = pedales.sort((a, b) => b.x - a.x)[0];
      if (p) { const dy = p.y - c.y, dz = p.z - c.z; u.biela = Math.max(0.15, Math.min(0.19, Math.hypot(dy, dz))); u.fase0 = Math.atan2(-dz, -dy); } }
    const eje = b => { const q = b.getWorldQuaternion(new THREE.Quaternion()).invert(); return { b, rest: b.quaternion.clone(), eje: new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize() }; };
    u.canyon = { ruedas: [eje(bR), eje(bF)], plato: bC ? eje(bC) : null, giroRueda: 0 };
    /* 14-dic (Carlos: «el pedal y los pies ya giran pero se ve separado, no se suelda el pedal a la zapatilla»): los pedales del modelo giraban soldados a la biela (de pie atravesaban la suela, inclinados no la tocaban).
       Se guarda su giro de reposo respecto a la bici y en cada fotograma se deshace el giro del plato: el pedal queda plano bajo la zapatilla, como uno de verdad */
    { env.updateMatrixWorld(true); const qe = env.getWorldQuaternion(new THREE.Quaternion()).invert(); u.canyon.pedales = [hueso('RightPeddle'), hueso('LeftPeddle')].filter(Boolean).map(b => ({ b, q: qe.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())) })); }
    /* v351 (Carlos: «que parezca que giran las ruedas»): un disco gris translúcido dentro de cada llanta que aparece con la velocidad, como el borrón de los radios */
    try { u.canyon.discos = u.canyon.ruedas.map(r => { const s = r.b.getWorldScale(new THREE.Vector3()).x || 1, m = new THREE.Mesh(new THREE.CircleGeometry(0.285 / s, 32), new THREE.MeshBasicMaterial({ color: 0x2f3236, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), r.eje); m.renderOrder = 2; r.b.add(m); return m; }); } catch(e) {}
    try { extrasBici(g, u, BICIS[(Kc || coloresUsuario()).bici || biciDe(USUARIO)]); } catch(e) {}
    { const cr_ = $('credito3d'); if (cr_) cr_.textContent = [R.credito, window.CREDITO_ARB].filter(Boolean).join(' · '); }   /* 12-dic: en la app nueva no hay recuadro de créditos; antes esto rompía la Canyon y salía la bici dibujada */
    log('3D: bici Canyon puesta bajo el ciclista.');
  } catch(e) { log('3D: no se pudo poner la Canyon (' + e.message + '); queda la bici dibujada.'); }
  return g;
}
const coloresUsuario = () => Object.assign({}, COLORES_CICLISTA, U.colores || {}, coloresRopa(USUARIO), { casco: (U.colores || {}).casco || COLORES_CICLISTA.casco });   /* 29-dic (Carlos: «que mi casco y el de Susana sean blancos… así siempre me encontraré»): blanco con cualquier ropa */
function girarCanyon(u, avance){
  const C = u.canyon; if (!C) return; const q = new THREE.Quaternion();
  C.giroRueda += avance / 0.35;
  if (C.discos) { const ahora = performance.now(), dt = C.tAnt ? Math.max(0.005, (ahora - C.tAnt) / 1000) : 0.016; C.tAnt = ahora; C.vel = (C.vel || 0) + (avance / dt - (C.vel || 0)) * 0.2; const op = Math.max(0, Math.min(0.3, (C.vel - 2) / 8 * 0.3)); for (const d of C.discos) { d.material.opacity = op; d.visible = op > 0.01; } }
  for (const r of C.ruedas) r.b.quaternion.copy(r.rest).multiply(q.setFromAxisAngle(r.eje, C.giroRueda));
  if (C.plato) C.plato.b.quaternion.copy(C.plato.rest).multiply(q.setFromAxisAngle(C.plato.eje, u.giro - (u.fase0 || 0)));
  if (C.pedales && u.biciEnv) { const qe = u.biciEnv.getWorldQuaternion(new THREE.Quaternion()).invert(); for (const p of C.pedales) { const pa = p.b.parent; pa.updateWorldMatrix(true, false); const qp = qe.clone().multiply(pa.getWorldQuaternion(new THREE.Quaternion())).invert(); p.b.quaternion.copy(qp.multiply(p.q)); } }
}
function posarPiernas(g){
  const u = g.userData, L = 0.5, BIELA = u.biela || 0.17, V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const p of u.piernas) {
    const a = u.giro + (p.lado > 0 ? 0 : Math.PI);
    const pedal = V(p.x, u.bb.y - Math.cos(a) * BIELA, u.bb.z - Math.sin(a) * BIELA);
    hueso(p.biela, V(0.08 * p.lado, u.bb.y, u.bb.z), V(0.08 * p.lado, pedal.y, pedal.z));
    const cad = V(p.x, u.cadera.y, u.cadera.z), pie = pedal.clone().add(V(0, 0.05, 0));
    const d = new THREE.Vector3().subVectors(pie, cad); let D = d.length(); d.multiplyScalar(1 / D);
    if (D > 2 * L - 0.001) { D = 2 * L - 0.001; pie.copy(cad).addScaledVector(d, D); }
    const h = Math.sqrt(L * L - (D / 2) * (D / 2)), rodilla = cad.clone().addScaledVector(d, D / 2).add(V(0, d.z * h, -d.y * h));
    hueso(p.muslo, cad, rodilla); if (p.musloPiel) hueso(p.musloPiel, cad, rodilla); if (p.rodilla.userData.barrido) actualizarRodilla(p.rodilla, cad.clone().lerp(rodilla, 0.84), rodilla, rodilla.clone().lerp(pie, 0.1)); else p.rodilla.position.copy(rodilla); hueso(p.tibia, rodilla, pie);
    if (p.calcetin) hueso(p.calcetin, pie.clone().lerp(rodilla, 0.22), pie);
    p.pie.position.copy(pie).add(V(0, -0.02, 0.05));
  }
}
function b64aBuffer(s){ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
const licra = (c, rugoso, lustre) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rugoso, metalness: 0, sheen: lustre, sheenRoughness: 0.55, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.45) });
const pielCon = color => new THREE.MeshPhysicalMaterial({ color, map: PIEL_TEX, roughness: 0.6, metalness: 0, sheen: 0.7, sheenColor: new THREE.Color(0xffc9ad), sheenRoughness: 0.45 });
function hueso(m, a, b){ const d = new THREE.Vector3().subVectors(b, a), L = d.length() || 0.001; m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.multiplyScalar(1 / L)); }
function texturaBarba(colorRostro){
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  const suave = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < H; j++) { const th = (j + 0.5) / H * Math.PI, dy = Math.cos(th), st = Math.sin(th), vol = 0.84 + 0.16 * Math.pow(Math.sin(Math.PI * (1 - j / H)), 0.6);
    for (let i = 0; i < W; i++) { const ph = (i + 0.5) / W * Math.PI * 2, dx = -Math.cos(ph) * st, dz = Math.sin(ph) * st, k = (j * W + i) * 4;
      // zona de barba: por debajo de una línea que baja desde la patilla (delante de la oreja) hasta el pómulo; por delante de la nuca
      const ax = Math.abs(dx), limite = -0.02 - 0.3 * suave(0.35, 0.95, dz) + 0.06 * suave(0.6, 0.98, dz);
      let dens = suave(limite + 0.04, limite - 0.06, dy) * suave(-0.35, -0.05, dz) * (ax > 0.97 && dy > -0.3 ? 0 : 1);
      // bigote: encima del labio de arriba; la mejilla alta queda limpia
      const bigote = suave(0.27, 0.2, ax) * suave(-0.25, -0.3, dy) * suave(-0.36, -0.33, dy) * suave(0.5, 0.75, dz);
      dens = Math.max(dens, bigote); const labio = colorRostro(dx, dy, dz); if (labio === 3 || labio === 2) dens = 0;
      const punto = azar(), pelo = dens * (punto < 0.55 ? 0.55 + 0.45 * azar() : 0.25 * azar());
      const r = 255 * vol, g = 250 * vol, b = 246 * vol, o = 1 - 0.5 * pelo;           // oscurece hacia un gris azulado
      d[k] = r * o * (1 - 0.06 * pelo); d[k + 1] = g * o * (1 - 0.03 * pelo); d[k + 2] = b * o; d[k + 3] = 255; } }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function hacerCasco(K, C, sencillo){
  const g = new THREE.Group(); g.position.copy(C);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SX = 0.085, SY = 0.1155, SZF = 0.102, SZB = 0.1155;               // la cabeza (sin mandíbula)
  const tabla = (T, x) => { for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [x0, y0] = T[i - 1], [x1, y1] = T[i], t = (x - x0) / (x1 - x0), s = (1 - Math.cos(Math.PI * t)) / 2; return y0 + (y1 - y0) * s; } return T[T.length - 1][1]; };
  // altura del borde (sobre el centro de la cabeza) según el ángulo: 0 delante, π detrás
  const BORDE = [[0, 0.052], [0.55, 0.048], [0.95, 0.026], [1.3, 0.016], [1.6, 0.03], [2.05, 0.008], [2.6, -0.03], [Math.PI, -0.042]];
  const sup = (a, v, extra = 0) => {
    const yr = tabla(BORDE, Math.abs(a)), e0 = Math.asin(Math.max(-0.9, Math.min(0.9, yr / SY))), e = e0 + (Math.PI / 2 - e0) * Math.pow(v, 0.9);
    const ce = Math.cos(e), dx = Math.sin(a) * ce, dz = Math.cos(a) * ce, dy = Math.sin(e), sz = dz > 0 ? SZF : SZB;
    const p = V(dx * SX, dy * SY, dz * sz), n = V(p.x / (SX * SX), p.y / (SY * SY), p.z / (sz * sz)).normalize();
    const atras = Math.max(0, -dz), cola = 0.01 * Math.pow(atras, 3) * Math.exp(-Math.pow((e - 0.3) / 0.38, 2));   // cola hacia atrás (7-dic tarde, Carlos: «esa chepa… debería acabar más recta hacia el cuello»: de 4,2 a 1 cm)
    const lados = 0.004 * Math.pow(Math.abs(dx), 2);                                                                  // algo más ancho en las sienes
    p.addScaledVector(n, 0.023 + cola + lados + extra);
    if (p.y > 0.085) p.y = 0.085 + (p.y - 0.085) * 0.86;                                                              // techo aplanado
    return p; };
  const NA = sencillo ? 28 : 120, NV = sencillo ? 7 : 44;
  const malla = (v0, v1, extra, mat, uvs) => { const pos = [], uv = [], idx = [], nv = Math.max(2, Math.round(NV * (v1 - v0)));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= NA; i++) { const a = -Math.PI + 2 * Math.PI * i / NA, p = sup(a, v0 + (v1 - v0) * j / nv, extra); pos.push(p.x, p.y, p.z);
      uv.push(0.5 + p.x / 0.3, 0.5 + (p.z + 0.02) / 0.34); }
    for (let j = 1; j <= nv; j++) for (let i = 1; i <= NA; i++) { const A = (j - 1) * (NA + 1) + i - 1, B = A + NA + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  // agujeros: dibujados en planta (u = lado, v = de atrás a delante); blanco = concha, negro = agujero
  const lienzo = (desenfoque) => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); if (desenfoque) x.filter = 'blur(' + desenfoque + 'px)';
    const P = (px, pz) => [256 + px / 0.3 * 512, 512 - (0.5 + (pz + 0.02) / 0.34) * 512];   // del casco (m) al lienzo
    const ranura = (pts, ancho) => { x.beginPath(); pts.forEach(([px, pz], k) => { const [X, Y] = P(px, pz); k ? x.lineTo(X, Y) : x.moveTo(X, Y); });
      x.lineWidth = ancho / 0.3 * 512; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#000'; x.stroke(); };
    for (const s of [-1, 1]) {
      ranura([[0.021 * s, 0.098], [0.024 * s, 0.05]], 0.016);                     // tomas delanteras, grandes
      ranura([[0.058 * s, 0.088], [0.066 * s, 0.045]], 0.014);
      ranura([[0.085 * s, 0.066], [0.093 * s, 0.03]], 0.01);
      ranura([[0.03 * s, 0.022], [0.034 * s, -0.035]], 0.013);                    // canales del centro
      ranura([[0.07 * s, 0.012], [0.078 * s, -0.03]], 0.011);
      ranura([[0.026 * s, -0.062], [0.034 * s, -0.105]], 0.012);                  // salidas de atrás, abiertas hacia fuera
      ranura([[0.06 * s, -0.052], [0.076 * s, -0.09]], 0.011); }
    ranura([[0, 0.012], [0, -0.04]], 0.009);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  const conchaM = new THREE.MeshStandardMaterial({ color: K.casco, roughness: 0.28, metalness: 0.05, alphaMap: lienzo(0), alphaTest: 0.5, bumpMap: lienzo(5), bumpScale: 4, side: THREE.DoubleSide });
  const foam = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.92, side: THREE.DoubleSide });
  malla(0, 1, 0, conchaM);                                                                   // concha
  malla(0, 1, -0.016, foam);                                                                 // relleno negro (se ve por los agujeros)
  // canto: une la concha y el relleno por abajo
  { const pos = [], idx = [];
    for (let i = 0; i <= NA; i++) { const a = -Math.PI + 2 * Math.PI * i / NA, p = sup(a, 0, 0), q = sup(a, 0, -0.016); pos.push(p.x, p.y, p.z, q.x, q.y, q.z); if (i) { const A = (i - 1) * 2; idx.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, foam)); }
  // franja fina del color del equipo, justo encima del canto
  malla(0.03, 0.075, 0.0025, new THREE.MeshStandardMaterial({ color: K.franja, roughness: 0.35, alphaMap: lienzo(0), alphaTest: 0.5 }));
  // rueda de ajuste en la nuca, con su soporte
  { const neg = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5 }), rueda = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 24), neg);
    rueda.rotation.x = Math.PI / 2 + 0.35; rueda.position.set(0, -0.07, -0.13); g.add(rueda);
    const cant = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0025, 6, 24), new THREE.MeshStandardMaterial({ color: K.franja, roughness: 0.4 })); cant.rotation.copy(rueda.rotation); cant.position.copy(rueda.position).add(V(0, -0.002, -0.006)); g.add(cant);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.008, 0.006), neg); b.position.set(0.038 * s, -0.062, -0.12); b.rotation.set(0.35, 0.55 * s, -0.22 * s); g.add(b); } }
  return g;
}
const tono = (h, v) => { const c = new THREE.Color(h); c.offsetHSL(0, 0, v || 0); return [c.r, c.g, c.b]; };
async function gz(txt){ const s = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')); return new Uint8Array(await new Response(s).arrayBuffer()); }
const BICIS = {
  mia:      { nombre: 'la de siempre' },
  /* v369 (Carlos: «deja en el catálogo las bicis que llevan Susana y Carlos ahora»): las de cada uno, con nombre, para que el otro también pueda cogerla */
  carlos:   { nombre: 'La de Carlos', cuadro: 0x2f6b47 },
  susana:   { nombre: 'La de Susana', original: true },
  original: { nombre: 'Canyon original (rosa)', original: true },
  roja:     { nombre: 'Roja', llantaDeco: { estilo: 'franja', color: 0xf0f0ec }, cuadro: 0xc41f1f, comp: 0x1c1e21, llanta: 0x1c1e21, cubierta: 0x18191b, sillin: 0x1c1e21 },
  verde:    { nombre: 'Verde Menú', llantaDeco: { estilo: 'rotulos', colores: [0xf0f0ec] }, cuadro: 0x2f6b47, comp: 0x1e2124, llanta: 0x1e2124, cubierta: 0x18191b, sillin: 0x18191b },
  negra:    { nombre: 'Aero negra', cuadro: 0x1c1e21, comp: 0x1c1e21, llanta: 0x141517, cubierta: 0x18191b, sillin: 0x141517, perfil: 0.065, rotulo: 0x8a8f96 },
  blanca:   { nombre: 'Blanca', llantaDeco: { estilo: 'franja', color: 0xf0f0ec }, cuadro: 0xf0f0ec, comp: 0xf0f0ec, llanta: 0x1c1e21, cubierta: 0x8a6a45, sillin: 0x1c1e21 },
  celeste:  { nombre: 'Celeste y plata', cuadro: 0x7fcfc0, comp: 0xb9bec4, llanta: 0xb9bec4, cubierta: 0x8a6a45, sillin: 0x6b4a2b },
  azul:     { nombre: 'Azul eléctrico', cuadro: 0x1f5fd6, comp: 0xf0f0ec, llanta: 0xf0f0ec, cubierta: 0x18191b, sillin: 0xf0f0ec },
  amarilla: { nombre: 'Amarilla de líder', llantaDeco: { estilo: 'bloques', colores: [0xf2c500] }, cuadro: 0xf2c500, comp: 0x1c1e21, llanta: 0x1c1e21, cubierta: 0x18191b, sillin: 0x1c1e21 },
  naranja:  { nombre: 'Naranja y negra', llantaDeco: { estilo: 'degradado', colores: [0x1c1e21, 0xe8641e] }, cuadro: 0xe8641e, comp: 0x1c1e21, llanta: 0x1c1e21, cubierta: 0x18191b, sillin: 0xe8641e },
  lila:     { nombre: 'Lila y oro', cuadro: 0xb48ad8, comp: 0xd4af37, llanta: 0xf4f0fa, cubierta: 0x18191b, sillin: 0xf4f0fa },
  gravel:   { nombre: 'Gravel arena', cuadro: 0xb8a57a, comp: 0x2b2b2b, llanta: 0x2b2b2b, cubierta: 0x8a6a45, sillin: 0x3a2a1a },
  /* inspiradas en las bicis que enseñó Carlos (sin marcas): zonas = [u0, u1, v0, v1, color] con u de atrás (0) a delante (1) y v de abajo (0) a arriba (1) del cuadro; degradado = [color atrás, color delante] */
  tricolor:  { nombre: 'Tricolor (estilo Trek)', llantaDeco: { estilo: 'rotulos', colores: [0xf2c500, 0xd0202a, 0x3fa9f5] }, cuadro: 0x1b2a6b, zonas: [[0, 0.34, 0, 1, 0xf2c500], [0.3, 0.52, 0.62, 1, 0xd0202a], [0.8, 1, 0, 0.45, 0x3fa9f5]], comp: 0x1b2a6b, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0x18191b, perfil: 0.055, rotulo: 0xf0f0ec, bidones: 0x2a5fd6 },
  blancaRoja: { nombre: 'Blanca y roja (estilo Trek Segafredo)', llantaDeco: { estilo: 'franja', color: 0xd81c1a }, cuadro: 0xf2f2ef, zonas: [[0.42, 0.95, 0, 0.72, 0xd81c1a], [0.36, 0.48, 0.78, 1, 0xd81c1a]], comp: 0xf2f2ef, llanta: 0x2a2c2f, cubierta: 0xd9c79c, sillin: 0x2a2c2f, perfil: 0.075, rotulo: 0x8a8f96 },
  aeroBlanca:   { nombre: 'Aero de tubos gruesos, blanca y roja', llantaDeco: { estilo: 'mitad', color: 0xd81c1a }, cuadro: 0xf2f2ef, zonas: [[0.42, 0.95, 0, 0.72, 0xd81c1a]], comp: 0xf2f2ef, llanta: 0x2a2c2f, cubierta: 0xd9c79c, sillin: 0x2a2c2f, perfil: 0.08, rotulo: 0x8a8f96, forma: { grosor: 0.009 } },
  aeroNegra:    { nombre: 'Aero de tubos gruesos, negra', llantaDeco: { estilo: 'degradado', colores: [0x141517, 0x8a8f96] }, cuadro: 0x1c1e21, zonas: [[0.45, 0.8, 0.15, 0.5, 0x8a8f96]], comp: 0x1c1e21, llanta: 0x141517, cubierta: 0x18191b, sillin: 0x141517, perfil: 0.08, rotulo: 0xf0f0ec, forma: { grosor: 0.009 } },
  compactaGranate: { nombre: 'Compacta (tubo inclinado), granate', llantaDeco: { estilo: 'franja', color: 0xc0284a }, cuadro: 0x8c1534, comp: 0x1c1e21, llanta: 0x1c1e21, cubierta: 0x18191b, sillin: 0x1c1e21, perfil: 0.05, rotulo: 0x8c1534, bidones: 0x18191b, dosBidones: true, forma: { caida: 0.09 } },
  compactaCeleste: { nombre: 'Compacta fina, celeste', cuadro: 0x7fd6c4, comp: 0x7fd6c4, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0xf0f0ec, perfil: 0.035, rotulo: 0x7fd6c4, forma: { caida: 0.09, grosor: -0.004 } },
  compactaMorada: { nombre: 'Compacta de tubos gruesos, morada y rosa', llantaDeco: { estilo: 'degradado', colores: [0x18191b, 0xff4fb0] }, cuadro: 0x3a1f5c, zonas: [[0.75, 1, 0, 0.6, 0xff4fb0]], comp: 0x3a1f5c, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0x18191b, perfil: 0.065, rotulo: 0xff4fb0, bidones: 0xff4fb0, forma: { caida: 0.08, grosor: 0.007 } },
  turquesa:  { nombre: 'Turquesa oscuro (estilo Bianchi)', llantaDeco: { estilo: 'franja', color: 0x5fe0d0 }, cuadro: 0x1d5f6e, zonas: [[0.55, 0.85, 0.3, 0.75, 0x5fe0d0]], comp: 0x1d5f6e, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0x18191b, perfil: 0.06, rotulo: 0x5fe0d0 },
  lilaTete:  { nombre: 'Lila claro (estilo Tête de la Course)', llantaDeco: { estilo: 'bloques', colores: [0xc8a6e6] }, cuadro: 0xc8a6e6, comp: 0xc8a6e6, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0x18191b, perfil: 0.055, rotulo: 0xf0f0ec, bidones: 0x18191b },
  carbono:   { nombre: 'Carbono y blanco (estilo S-Works)', llantaDeco: { estilo: 'rotulos', colores: [0xf0f0ec] }, cuadro: 0x202225, zonas: [[0.45, 0.8, 0.15, 0.5, 0xe8e8e8]], comp: 0x202225, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0xf0f0ec, perfil: 0.068, rotulo: 0xf0f0ec },
  granate:   { nombre: 'Granate (estilo Lapierre)', llantaDeco: { estilo: 'rotulos', colores: [0xf0f0ec] }, cuadro: 0x8c1534, comp: 0x1c1e21, llanta: 0x1c1e21, cubierta: 0x18191b, sillin: 0x1c1e21, perfil: 0.05, rotulo: 0x8c1534, bidones: 0x18191b, dosBidones: true },
  blancaPlata: { nombre: 'Blanca y plata (estilo Pinarello)', llantaDeco: { estilo: 'franja', color: 0x7fc8e8 }, cuadro: 0xf2f2ef, zonas: [[0.35, 0.65, 0.3, 0.6, 0x7fc8e8]], comp: 0xf2f2ef, llanta: 0xb4b9be, cubierta: 0x18191b, sillin: 0xf2f2ef, perfil: 0.07, rotulo: 0x18191b },
  celesteBi: { nombre: 'Celeste con negro (estilo Bianchi clásica)', llantaDeco: { estilo: 'franja', color: 0x7fd6c4 }, cuadro: 0x7fd6c4, zonas: [[0, 0.3, 0, 0.45, 0x18191b]], comp: 0x7fd6c4, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0xf0f0ec },
  degradadoAzul: { nombre: 'Degradado azul (estilo Movistar)', llantaDeco: { estilo: 'degradado', colores: [0x16235a, 0x45b4f5] }, degradado: [0x16235a, 0x45b4f5], comp: 0x45b4f5, llanta: 0x18191b, cubierta: 0x18191b, sillin: 0x16235a, perfil: 0.058, rotulo: 0xf0f0ec, bidones: 0x45b4f5, dosBidones: true },
  negraRosa: { nombre: 'Negra y rosa (estilo Cannondale)', llantaDeco: { estilo: 'bloques', colores: [0xff4fb0] }, cuadro: 0x1c1e21, zonas: [[0.85, 1, 0, 0.5, 0xff4fb0], [0.15, 0.3, 0.3, 0.6, 0xff4fb0]], comp: 0x1c1e21, llanta: 0x18191b, cubierta: 0x8a6a45, sillin: 0x1c1e21, perfil: 0.045, rotulo: 0xff4fb0, bidones: 0xff4fb0, dosBidones: true },
  clasica:      { nombre: 'Clásica de carretera (verde)', modelo: 'clasica' },
  clasicaNaranja: { nombre: 'Clásica de carretera (naranja)', modelo: 'clasica', flanco: 0x1c1c1c, llantaCl: 0xb9bec4, cuadro: 0xe8641e },   /* v359 (Carlos mandó «road_bike»): otro modelo, de tanity */
  clasicaRoja:  { nombre: 'Clásica de carretera (granate)', modelo: 'clasica', llantaCl: 0xb9bec4, cuadro: 0x7a1820 },
  clasicaCrema: { nombre: 'Clásica de carretera (crema)', modelo: 'clasica', flanco: 0xd9c79c, llantaCl: 0x8a8f96, cuadro: 0xe2d6b8 },
  clasicaAzul:  { nombre: 'Clásica de carretera (azul)', modelo: 'clasica', flanco: 0x6e737a, llantaCl: 0x1e3f7a, cuadro: 0x1e3f7a },
  /* v363: de la ficha de Gemini que trajo Carlos (S-Works Tarmac SL8 Red Bull-BORA 2025: aero, stack 544, reach 384, tirantes bajos, diagonal muy grueso, llanta 51 mm,
     azul noche con «pegatinas» tono sobre tono). Las medidas casan con nuestra aero; se engordan los tubos, cae un poco el superior y se motea el cuadro */
  tarmacRB: { nombre: 'Tarmac SL8 Red Bull (inspirada)', tipo: 'polivalente', llantaDeco: { estilo: 'rotulos', colores: [0xffffff, 0x6ec6ea, 0xffffff] }, cuadro: 0x0f204b, manchas: [0x1e3c78, 0x2f5aa8, 0x16306a, 0x0a1838], comp: 0x0f204b, llanta: 0x1a1a1a, cubierta: 0x1c1c1c, sillin: 0x111111, perfil: 0.051, rotulo: 0xffffff, forma: { grosor: 0.006, caida: 0.03, recto: true },
    /* v364 (Carlos: «alguna rayita de color, algún punto rojo y línea blanca»): calcomanías pegadas a la superficie del cuadro, en coordenadas del cuadro (u de atrás a delante, v de abajo arriba) */
    calcos: [{ de: [0.497, 0.24], a: [0.77, 0.655], ancho: 0.016, lado: 0.012, color: 0xffffff }, { de: [0.52, 0.24], a: [0.79, 0.65], ancho: 0.005, lado: -0.016, color: 0x6ec6ea },
             { de: [0.385, 0.765], a: [0.405, 0.83], ancho: 0.008, color: 0x6ec6ea }, { de: [0.405, 0.762], a: [0.425, 0.832], ancho: 0.008, color: 0x6ec6ea }, { de: [0.425, 0.76], a: [0.445, 0.834], ancho: 0.008, color: 0xffffff },
             { punto: [0.848, 0.735], r: 0.02, color: 0xd8202a }, { punto: [0.848, 0.735], r: 0.008, color: 0xf2c500 }] },
  /* v364: Canyon Aeroad CFR Alpecin (ficha de Gemini; pintura sacada de la foto: tornasolada turquesa → morado) */
  aeroadAlpecin: { nombre: 'Aeroad CFR tornasol (inspirada)', tipo: 'aero', llantaDeco: { estilo: 'degradado', colores: [0x1fb3a4, 0x6a3fc8], rotulo: 0xffffff }, horquilla: 0x4a4fc8, degradado: [0x1fb3a4, 0x2a6fd0, 0x6a3fc8], dirDeg: [0.35, 1], comp: 0x1c1e21, llanta: 0x18191b, cubierta: 0x1c1c1c, sillin: 0x111111, perfil: 0.05, rotulo: 0xffffff, forma: { grosor: 0.004 } },
  /* v364: Van Rysel RCR-F (ficha de Gemini; foto: negra atrás, azul y verde delante, bidones azules) */
  vanRysel: { nombre: 'Van Rysel RCR-F (inspirada)', tipo: 'aero', llantaDeco: { estilo: 'rotulos', colores: [0xffffff, 0x5fe08a, 0xffffff] }, horquilla: 0x4fd08a, degradado: [0x121212, 0x121212, 0x1530a0, 0x2f9a78, 0x5fe08a], dirDeg: [1, 0.2], comp: 0x121212, llanta: 0x1a1a1a, cubierta: 0x1c1c1c, sillin: 0x111111, perfil: 0.0625, rotulo: 0xffffff, bidones: 0x1f4fd6, dosBidones: true, forma: { grosor: 0.007, caida: 0.04 },
    calcos: [{ de: [0.5, 0.235], a: [0.75, 0.62], ancho: 0.02, lado: 0.006, color: 0xffffff, trozos: 9 }] },
  /* v364: Trek Madone SLR Lidl-Trek (ficha de Gemini y foto): el tubo superior se une bajo al del sillín, que sigue arriba como mástil; azul atrás, blanca delante, rayas rojas */
  /* v366 (Carlos: «la que tiene tubos y llantas menos aero, ¿podemos copiar alguna de estas decoraciones?»): la clásica con las pinturas de las aero; las calcomanías se trasladan tubo a tubo */
  clasicaColnago: { nombre: 'Clásica blanca campeón del mundo', modelo: 'clasica', flanco: 0x1c1c1c, llantaCl: 0xf0f0ec, de: 'colnago', cuadro: 0xf4f4f2 },
  clasicaTarmac:  { nombre: 'Clásica azul noche con punto rojo', modelo: 'clasica', flanco: 0x1c1c1c, llantaCl: 0x0f204b, de: 'tarmacRB', cuadro: 0x0f204b },
  clasicaMadone:  { nombre: 'Clásica azul y blanca (Lidl-Trek)', modelo: 'clasica', llantaCl: 0x1c1e21, de: 'madone', cuadro: 0xf2f2ef },
  clasicaVanRysel: { nombre: 'Clásica negra, azul y verde', modelo: 'clasica', flanco: 0x7a7f86, llantaCl: 0x1530a0, de: 'vanRysel', cuadro: 0x121212 },
  /* v365: Colnago Y1Rs de Pogačar, campeón del mundo (ficha de Gemini y dos fotos): blanca entera con horquilla blanca, arcoíris en el tubo superior y la horquilla, letrero negro en el diagonal,
     unión baja del tubo superior y llantas con letras blancas grandes */
  colnago: { nombre: 'Colnago Y1Rs campeón del mundo (inspirada)', tipo: 'polivalente', cuadro: 0xf4f4f2, horquilla: 0xf4f4f2, comp: 0x16181b, llanta: 0x18191b, cubierta: 0x1c1c1c, sillin: 0x111111, perfil: 0.049, rotulo: 0x111111, llantaLetras: 0xf0f0f0,
    forma: { grosor: 0.006, desfase: 0.07 },
    calcos: [{ de: [0.405, 0.755], a: [0.409, 0.86], ancho: 0.0075, color: 0x1f5fd6 }, { de: [0.414, 0.755], a: [0.417, 0.86], ancho: 0.0075, color: 0xd8202a }, { de: [0.422, 0.755], a: [0.426, 0.86], ancho: 0.0075, color: 0x111111 }, { de: [0.431, 0.755], a: [0.434, 0.86], ancho: 0.0075, color: 0xf2c500 }, { de: [0.439, 0.755], a: [0.443, 0.86], ancho: 0.0075, color: 0x1fa040 }, { en: 'horquilla', de: [0.856, 0.565], a: [0.936, 0.585], ancho: 0.014, color: 0x1f5fd6 }, { en: 'horquilla', de: [0.861, 0.548], a: [0.941, 0.568], ancho: 0.014, color: 0xd8202a }, { en: 'horquilla', de: [0.865, 0.531], a: [0.945, 0.551], ancho: 0.014, color: 0x111111 }, { en: 'horquilla', de: [0.869, 0.514], a: [0.949, 0.534], ancho: 0.014, color: 0xf2c500 }, { en: 'horquilla', de: [0.873, 0.497], a: [0.953, 0.517], ancho: 0.014, color: 0x1fa040 },
             { de: [0.555, 0.32], a: [0.725, 0.585], ancho: 0.034, color: 0x111111, trozos: 7 }] },
  aeroEsmeralda: { nombre: 'Aero esmeralda y cobre', tipo: 'aero', llantaDeco: { estilo: 'franja', color: 0xc77a45 }, horquilla: 0x0f8f78, degradado: [0x0b2f33, 0x0c5f58, 0x12a488, 0x1fbf9c], dirDeg: [0.8, 0.45], comp: 0x15181a, llanta: 0x15171a, cubierta: 0x1a1a1a, sillin: 0x111111, perfil: 0.062, rotulo: 0xc77a45, bidones: 0x15181a, dosBidones: true, forma: { grosor: 0.007, mastil: 0.03, horquillaAncha: { abre: 0.034, pala: 1.6 } },
    calcos: [{ de: [0.5, 0.235], a: [0.79, 0.665], ancho: 0.007, lado: 0.02, color: 0xc77a45 }, { de: [0.5, 0.235], a: [0.79, 0.665], ancho: 0.004, lado: 0.006, color: 0xf0d2b4 }, { de: [0.08, 0.12], a: [0.34, 0.08], ancho: 0.008, color: 0xc77a45 }, { de: [0.42, 0.79], a: [0.72, 0.835], ancho: 0.006, color: 0xc77a45 }] },
  ventisca: { nombre: 'Turquesa ventisca', tipo: 'polivalente', llantaDeco: { estilo: 'bloques', colores: [0xf2f4f3, 0xff7a59] }, horquilla: 0xf2f4f3, cuadro: 0x35d3c6, zonas: [[0.30, 0.42, 0, 0.55, 0xf2f4f3], [0.62, 0.70, 0, 0.72, 0xf2f4f3], [0.74, 0.77, 0, 0.76, 0xff7a59]], comp: 0x1c1e21, llanta: 0x1a1c1f, cubierta: 0x1a1a1a, sillin: 0x111111, perfil: 0.05, rotulo: 0xff7a59, bidones: 0xf2f4f3, dosBidones: true, forma: { grosor: 0.003 },
    calcos: [{ de: [0.08, 0.12], a: [0.34, 0.08], ancho: 0.007, color: 0xff7a59 }, { de: [0.48, 0.80], a: [0.78, 0.845], ancho: 0.006, color: 0xf2f4f3 }] },
  madone: { nombre: 'Madone SLR Lidl-Trek (inspirada)', tipo: 'aero', llantaDeco: { estilo: 'franja', color: 0xe30613 }, horquilla: 0xf2f2ef, cuadro: 0xf2f2ef, zonas: [[0, 0.43, 0, 1, 0x0b3fa8], [0.43, 0.5, 0, 0.45, 0x0b3fa8]], comp: 0x1c1e21, llanta: 0x18191b, cubierta: 0xb08a5e, sillin: 0x111111, perfil: 0.051, rotulo: 0xe30613, bidones: 0x1a2f7a, dosBidones: true,
    forma: { grosor: 0.006, mastil: 0.075 },
    calcos: [{ de: [0.44, 0.79], a: [0.56, 0.805], ancho: 0.014, color: 0xe30613 }, { de: [0.56, 0.3], a: [0.7, 0.52], ancho: 0.045, color: 0x15307a, trozos: 4 }, { de: [0.5, 0.24], a: [0.62, 0.42], ancho: 0.012, lado: -0.02, color: 0xe30613 },
             { de: [0.08, 0.12], a: [0.34, 0.08], ancho: 0.012, color: 0xe30613 }, { de: [0.08, 0.1], a: [0.34, 0.06], ancho: 0.008, lado: -0.012, color: 0xf2c500 }, { punto: [0.86, 0.66], r: 0.012, color: 0xf2c500 }] }
};
function biciDe(usuario){ let k = null; try { k = localStorage.getItem('simulador-bici-' + usuario); } catch(e) {} return k && BICIS[k] ? k : 'mia'; }
async function conClasica(g, P){
  if (!(window.RECURSOS_SIM && RECURSOS_SIM.biciClasica)) await cargarScript('recursos/bici-clasica.js'); const R = RECURSOS_SIM.biciClasica;
  const gl = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64aBuffer(R.glb), '', ok, mal)); const m = gl.scene, env = new THREE.Group(); env.add(m); env.updateMatrixWorld(true);
  const mallas = []; m.traverse(o => { if (o.isMesh) { o.castShadow = true; mallas.push(o); } }); const caja = o => new THREE.Box3().setFromObject(o), cen = o => caja(o).getCenter(new THREE.Vector3()), tam = o => caja(o).getSize(new THREE.Vector3());
  const grandes = mallas.filter(o => tam(o).y > 1.3); if (!grandes.length) throw new Error('sin ruedas');
  const ejeD = cen(grandes.find(o => cen(o).x > 0) || grandes[0]), ejeT = cen(grandes.find(o => cen(o).x < 0) || grandes[0]), dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let bb = null; for (const o of mallas) { const c = cen(o), s = tam(o); if (s.x > 0.4 && s.y > 0.4 && Math.abs(s.x - s.y) < 0.06 && s.z < 0.05 && c.y < 1 && Math.abs(c.x) < 0.8) { bb = c; break; } }   /* G6: el plato es un disco REDONDO; antes cogía la cadena (plana pero alargada) y el eje quedaba 38 cm atrás */ if (!bb) bb = new THREE.Vector3(-0.22, 0.63, 0);   /* el plato: un disco plano */
  const pivote = p => { const q = new THREE.Group(); m.updateMatrixWorld(true); q.position.copy(m.worldToLocal(p.clone())); m.add(q); q.updateMatrixWorld(true); return q; }, pD = pivote(ejeD), pT = pivote(ejeT), pB = pivote(new THREE.Vector3(bb.x, bb.y, 0));
  for (const o of mallas) { const c = cen(o), s = tam(o), mx = Math.max(s.x, s.y); const nm = o.name || '';
    const redonda = Math.abs(s.x - s.y) < 0.15 && s.z < 0.15; if (/^(spitsi|wheel)/i.test(nm) || (mx > 1.3 && redonda) || (mx < 0.4 && Math.abs(s.x - s.y) < 0.04 && Math.min(dist2(c, ejeD), dist2(c, ejeT)) < 0.06)) { (c.x > 0 ? pD : pT).attach(o); continue; }   /* el cuadro también es grande, pero no redondo */
    const dd = [s.x, s.y, s.z].sort((p, q) => p - q); if (dd[2] / Math.max(dd[1], 1e-3) > 6) continue;   /* cables: finos y largos, no giran */
    if (dist2(c, bb) < 0.43 && mx < 0.72 && c.y < 0.95) pB.attach(o); }   /* G6: 0.72 para que entren el plato (0.676) y la biela derecha (0.655); la cadena (1.29) sigue fuera */
  if (P.cuadro != null) for (const o of mallas) { const mt = o.material; if (mt && /^(orange\.metal|orangemetal|Blue)$/.test(mt.name)) { const n = mt.clone(); n.color = new THREE.Color(P.cuadro); n.metalness = 0.25; n.roughness = 0.4; n.userData.cuadroClasica = true; o.material = n; } }
  /* v367 (Carlos: «cambiar el color de la llanta y el flanco del neumático: algunas negras, otras como son, otras grises»): llanta y flanco de la clásica */
  for (const o of mallas) { const mt = o.material, nm = o.name || ''; if (!mt || !/^wheel/i.test(nm)) continue; const col = mt.name === 'wheel.orange' ? P.flanco : mt.name === 'metal.black' ? P.llantaCl : null;
    if (col != null) { const n = mt.clone(); n.color = new THREE.Color(col); if (mt.name === 'metal.black') { n.metalness = 0.55; n.roughness = 0.35; } o.material = n; } }   /* la pintura del cuadro (verde casi negro en el original) */
  if (P.de && BICIS[P.de]) try { decorarClasica(env, mallas.filter(o => o.material && o.material.name && /^(orange\.metal|orangemetal|Blue)$/.test(o.material.name.replace(/^(.*)$/, '$1')) || (o.material && o.material.userData && o.material.userData.cuadroClasica)), Object.assign({}, BICIS[P.de], { cuadro: P.cuadro })); } catch(e) { log('3D: decorado de la clásica: ' + e.message); }
  env.rotation.y = -Math.PI / 2; env.scale.setScalar(1.04 / ejeD.distanceTo(ejeT)); env.updateMatrixWorld(true);
  const W = o => o.getWorldPosition(new THREE.Vector3()); let pR = W(pT); const cj = new THREE.Box3().setFromObject(env);
  env.position.set(-pR.x, -cj.min.y, -0.48 - pR.z); env.updateMatrixWorld(true); { const bt = new THREE.Box3(); for (const q of [pD, pT]) bt.expandByObject(q); env.position.y -= bt.min.y; env.updateMatrixWorld(true); }   /* apoyada en las cubiertas */
  g.add(env); g.userData.biciEnv = env; g.updateMatrixWorld(true);
  { const g0 = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true); const bt = new THREE.Box3(); for (const q of [pD, pT]) bt.expandByObject(q); const ip = new THREE.Matrix4().copy(g.matrixWorld).invert(); const yb = new THREE.Vector3(0, bt.min.y, 0).applyMatrix4(ip).y; env.position.y -= yb; g.position.copy(g0); g.updateMatrixWorld(true); }
  const u = g.userData; for (const o of u.biciDibujada) o.visible = false; for (const p of u.piernas) p.biela.visible = false;
  const c = W(pB); u.bb = new THREE.Vector3(0, c.y, c.z); const ped = pB.children.filter(o => o.isMesh && tam(o).x < 0.3).map(o => ({ o, w: o.localToWorld(caja(o).getCenter(new THREE.Vector3()).clone().applyMatrix4(new THREE.Matrix4().copy(o.matrixWorld).invert())) }));
  const pW = pB.children.filter(o => o.isMesh).map(o => { const b = new THREE.Box3().setFromObject(o); return b.getCenter(new THREE.Vector3()); }).filter(v => Math.hypot(v.y - c.y, v.z - c.z) > 0.12).sort((a, b) => b.x - a.x)[0];
  if (pW) { const dy = pW.y - c.y, dz = pW.z - c.z; u.biela = Math.max(0.15, Math.min(0.19, Math.hypot(dy, dz))); u.fase0 = Math.atan2(-dz, -dy); }
  const eje = new THREE.Vector3(0, 0, -1), s = env.scale.x;
  u.canyon = { ruedas: [pT, pD].map(b => ({ b, rest: b.quaternion.clone(), eje })), plato: { b: pB, rest: pB.quaternion.clone(), eje }, giroRueda: 0 };
  try { u.canyon.discos = [pT, pD].map(b => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.285 / s, 32), new THREE.MeshBasicMaterial({ color: 0x2f3236, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); d.renderOrder = 2; b.add(d); return d; }); } catch(e) {}
  try { extrasBici(g, u, P); } catch(e) {}
  { const cr_ = $('credito3d'); if (cr_) cr_.textContent = [R.credito, window.CREDITO_ARB].filter(Boolean).join(' · '); }   /* 12-dic: en la app nueva no hay recuadro de créditos; antes esto rompía la Canyon y salía la bici dibujada */ log('3D: bici clásica puesta bajo el ciclista.'); return g; }
function pintarBici(m, P, K){   /* P: pintura de BICIS; K: colores del usuario (para «la de siempre») */
  const cuadro = P.cuadro != null ? P.cuadro : P.original ? null : K.biciCanyon; if (cuadro == null && P.comp == null && !P.degradado) return; const pendientes = [];
  m.traverse(o => { const c = o.isMesh && o.geometry.attributes.color; if (!c) return; const g = o.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position;
    const huesos = o.isSkinnedMesh ? o.skeleton.bones : [], esRueda = huesos.map(b => /^(Back|Front)_Wheel/.test(b.name));
    const rueda = i => { if (!si) return -1; let best = -1, w = 0; for (let k = 0; k < 4; k++) { const wk = sw.getComponent(i, k); if (wk > w) { w = wk; best = si.getComponent(i, k); } } return esRueda[best] ? best : -1; };
    // radio de cada rueda (en el espacio de la malla) para separar cubierta (fuera) de radios (dentro)
    const cen = {}, n = {}; for (let i = 0; i < c.count; i++) { const r = rueda(i); if (r < 0) continue; cen[r] = cen[r] || new THREE.Vector3(); cen[r].add(new THREE.Vector3().fromBufferAttribute(pos, i)); n[r] = (n[r] || 0) + 1; }
    for (const r in cen) cen[r].divideScalar(n[r]); const rmax = {}; for (let i = 0; i < c.count; i++) { const r = rueda(i); if (r < 0) continue; rmax[r] = Math.max(rmax[r] || 0, new THREE.Vector3().fromBufferAttribute(pos, i).distanceTo(cen[r])); }
    const pon = (i, hex, v) => { const t = hex && hex.isColor ? hex : new THREE.Color(hex); c.setXYZ(i, Math.min(1, t.r * v), Math.min(1, t.g * v), Math.min(1, t.b * v)); };
    const esCuadroV = new Uint8Array(c.count); for (let i = 0; i < c.count; i++) { const r0 = c.getX(i), g0 = c.getY(i), b0 = c.getZ(i), L0 = (r0 + g0 + b0) / 3; esCuadroV[i] = r0 - g0 > 0.12 && r0 > b0 ? 1 : Math.abs(L0 - 0.5) < 0.09 ? (rueda(i) >= 0 ? 4 : 3) : 0; }   /* v365: 1 cuadro, 3 horquilla/manillar/tija, 4 llanta */
    /* v359: coordenadas del cuadro (u de atrás a delante, v de abajo arriba) para zonas y degradados */
    let UV = null; if (P.zonas || P.degradado || P.manchas || P.horquilla != null) { const fr = []; for (let i = 0; i < c.count; i++) if (c.getX(i) - c.getY(i) > 0.12 && c.getX(i) > c.getZ(i)) fr.push(i);
      if (fr.length) { const bb = new THREE.Box3(), v3t = new THREE.Vector3(), cf = new THREE.Vector3(); for (const i of fr) { v3t.fromBufferAttribute(pos, i); bb.expandByPoint(v3t); cf.add(v3t); } cf.divideScalar(fr.length);
        const sz = bb.getSize(new THREE.Vector3()), ejes = ['x', 'y', 'z'].sort((a, b) => sz[b] - sz[a]), eL = ejes[0], eH = ejes[1];
        const atras = Object.keys(cen).find(r => /^Back_Wheel/.test(huesos[r] && huesos[r].name)), delante = Object.keys(cen).find(r => /^Front_Wheel/.test(huesos[r] && huesos[r].name));
        const sL = atras != null && delante != null ? Math.sign(cen[delante][eL] - cen[atras][eL]) || 1 : 1, ruedaC = atras != null ? cen[atras] : cf, sH = Math.sign(cf[eH] - ruedaC[eH]) || 1;
        UV = i => { v3t.fromBufferAttribute(pos, i); let u = (v3t[eL] - bb.min[eL]) / (sz[eL] || 1), v = (v3t[eH] - bb.min[eH]) / (sz[eH] || 1); if (sL < 0) u = 1 - u; if (sH < 0) v = 1 - v; return [u, v]; }; } }
    /* v359 (Carlos: «modificaciones de ancho o curva de tubos… un tercer modelo»): forma del cuadro: grosor (m, hacia fuera de la superficie) y caída del tubo superior (m, hacia atrás) */
    if (P.forma && !g.userData.formado) { g.userData.formado = true; const fr = []; for (let i = 0; i < c.count; i++) if (c.getX(i) - c.getY(i) > 0.12 && c.getX(i) > c.getZ(i)) fr.push(i);
      if (fr.length) { const bb = new THREE.Box3(), t = new THREE.Vector3(); for (const i of fr) bb.expandByPoint(t.fromBufferAttribute(pos, i)); const sz = bb.getSize(new THREE.Vector3()), eL = ['x', 'y', 'z'].sort((a, b) => sz[b] - sz[a])[0], upm = sz[eL] / 1.0;
        const nor = g.attributes.normal, F = P.forma, eH = ['x', 'y', 'z'].sort((a, b) => sz[b] - sz[a])[1], cf = new THREE.Vector3(); for (const i of fr) cf.add(t.fromBufferAttribute(pos, i)); cf.divideScalar(fr.length);
        const atras = Object.keys(cen).find(r => /^Back_Wheel/.test(huesos[r] && huesos[r].name)), delante = Object.keys(cen).find(r => /^Front_Wheel/.test(huesos[r] && huesos[r].name));
        const sL = atras != null && delante != null ? Math.sign(cen[delante][eL] - cen[atras][eL]) || 1 : 1, sH = Math.sign(cf[eH] - (atras != null ? cen[atras][eH] : cf[eH] - 1)) || 1;
        /* 23-dic noche (Carlos: «la horquilla delantera ¿podría ser ancha?»): horquilla abierta, de diseño propio: las patas se separan hacia la corona (m por lado), la pala se ensancha de perfil y todo vuelve a su sitio en el eje */
        if (F.horquillaAncha) { const H = F.horquillaAncha, eW = ['x', 'y', 'z'].find(e => e !== eL && e !== eH), ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, sEsc = sz[eH] / upm; let mw = 0; for (const i of fr) mw += t.fromBufferAttribute(pos, i)[eW]; mw /= fr.length;
          for (let i = 0; i < c.count; i++) { const L = (c.getX(i) + c.getY(i) + c.getZ(i)) / 3; if (Math.abs(L - 0.5) >= 0.09 || c.getX(i) - c.getY(i) > 0.12 || rueda(i) >= 0) continue;
            t.fromBufferAttribute(pos, i); let u = (t[eL] - bb.min[eL]) / sz[eL], v = (t[eH] - bb.min[eH]) / sz[eH]; if (sL < 0) u = 1 - u; if (sH < 0) v = 1 - v; const w = (t[eW] - mw) / upm; if (u < 0.83 || v < 0.19 || v > 0.7 || Math.abs(w) > 0.06) continue;
            const abre = ss((v - 0.17) / 0.33), cierra = 1 - ss((v - 0.63) / 0.07), k = abre * cierra, lado = Math.abs(w) / 0.033; t[eW] = mw + upm * (w * (1 + 0.35 * k) + Math.sign(w) * Math.min(1, lado) * H.abre * k);
            const px = u - 0.892, py = v * sEsc - 0.4215, dist = px * 0.908 + py * 0.419, g_ = dist * ((H.pala || 1) - 1) * ss((v - 0.15) / 0.2) * (1 - ss((v - 0.58) / 0.1)); t[eL] += sL * 0.908 * g_ * upm; t[eH] += sH * 0.419 * g_ * upm; pos.setXYZ(i, t.x, t.y, t.z); } }
        for (const i of fr) { t.fromBufferAttribute(pos, i); let u = (t[eL] - bb.min[eL]) / (sz[eL] || 1), v = (t[eH] - bb.min[eH]) / (sz[eH] || 1); if (sL < 0) u = 1 - u; if (sH < 0) v = 1 - v;
          if (F.grosor && nor) { const n = new THREE.Vector3().fromBufferAttribute(nor, i); t.addScaledVector(n, F.grosor * upm * (0.6 + 0.4 * Math.abs(n[eL]) < 2 ? 1 : 1)); }
          if (F.caida && v > 0.62) { const k = Math.max(0, Math.min(1, (0.86 - u) / 0.5)) * Math.min(1, (v - 0.62) / 0.2); t[eH] -= sH * F.caida * upm * k; }
          if (F.mastil && v > 0.68) { const k = Math.max(0, Math.min(1, (u - 0.325) / 0.075)) * Math.max(0, Math.min(1, (0.86 - u) / 0.46)) * Math.min(1, (v - 0.68) / 0.08); t[eH] -= sH * F.mastil * upm * k; }   /* v364: unión baja del tubo superior (Madone) */
          if (F.desfase && v > 0.2 && v < 0.79) { const EJE = [[0.18, 0.395], [0.25, 0.375], [0.35, 0.35], [0.45, 0.337], [0.55, 0.315], [0.65, 0.31], [0.72, 0.302], [0.8, 0.297]];   /* v365 (Carlos: «el sillín y la barra que baja a la biela nacen en sitios distintos»): el tubo del sillín se adelanta y se une al superior por delante de la tija, que queda atrás como mástil */
            let j = 0; while (j < EJE.length - 2 && v > EJE[j + 1][0]) j++; const ce = EJE[j][1] + (EJE[j + 1][1] - EJE[j][1]) * (v - EJE[j][0]) / (EJE[j + 1][0] - EJE[j][0]), du = u - ce;
            if (du > -0.012 && du < 0.045) { const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, w = v < 0.64 ? ss((v - 0.2) / 0.44) : 1 - ss((v - 0.64) / 0.15), fil = ss((du + 0.012) / 0.012); t[eL] += sL * F.desfase * w * fil * sz[eL]; } }
          if (F.recto && v > 0.19 && v < 0.77) { const EJE = [[0.18, 0.395], [0.25, 0.375], [0.35, 0.35], [0.45, 0.337], [0.55, 0.315], [0.65, 0.31], [0.72, 0.302], [0.78, 0.297]];   /* v364 (Carlos: «la barra del sillín a la biela, recta como la Specialized»): eje del tubo, medido */
            let j = 0; while (j < EJE.length - 2 && v > EJE[j + 1][0]) j++; const ce = EJE[j][1] + (EJE[j + 1][1] - EJE[j][1]) * (v - EJE[j][0]) / (EJE[j + 1][0] - EJE[j][0]), recta = 0.395 - 0.172 * (v - 0.18);
            if (Math.abs(u - ce) < 0.034) t[eL] += sL * (recta - ce) * 1.6 * sz[eL]; }
          pos.setXYZ(i, t.x, t.y, t.z); }
        pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); } }
    const colorCuadro = i => { if (!UV) return cuadro; const [u, v] = UV(i); if (P.zonas) for (const [u0, u1, v0, v1, hx] of P.zonas) if (u >= u0 && u <= u1 && v >= v0 && v <= v1) return hx;
      if (P.degradado) { const [au, av] = P.dirDeg || [1, 0], lo = Math.min(0, au) + Math.min(0, av), hi = Math.max(0, au) + Math.max(0, av), t = Math.max(0, Math.min(1, (au * u + av * v - lo) / ((hi - lo) || 1))), D = P.degradado, x = t * (D.length - 1), k = Math.min(D.length - 2, Math.floor(x));
        return new THREE.Color(D[k]).lerp(new THREE.Color(D[k + 1]), x - k); }
      if (P.manchas) { const cu = Math.floor(u * 22 + v * 7), cv = Math.floor(v * 9 - u * 3), hs = Math.abs(Math.sin(cu * 127.1 + cv * 311.7) * 43758.5453) % 1; return hs < 0.42 ? cuadro : P.manchas[Math.floor((hs - 0.42) / 0.58 * P.manchas.length)]; }   /* v363: «pegatinas» tono sobre tono */
      return cuadro; };
    for (let i = 0; i < c.count; i++) { const r0 = c.getX(i), g0 = c.getY(i), b0 = c.getZ(i), L = (r0 + g0 + b0) / 3, rd = rueda(i);
      if (r0 - g0 > 0.12 && r0 > b0) { const cc = colorCuadro(i); if (cc != null) pon(i, cc, Math.min(1.25, L / 0.45)); continue; }   /* el rojo de la Canyon: el cuadro */
      if (Math.abs(L - 0.5) < 0.09) { let hx = rd >= 0 ? P.llanta : P.comp; if (rd < 0 && P.horquilla != null && UV) { const [u, v] = UV(i); if (u > 0.83 && v < 0.68) hx = P.horquilla; } if (hx != null) pon(i, hx, 1); continue; }   /* v365: la horquilla puede ir de otro color */   /* gris medio: llantas, horquilla, tija y manillar */
      if (L < 0.2) { if (rd >= 0) { const d = new THREE.Vector3().fromBufferAttribute(pos, i).distanceTo(cen[rd]); if (d > rmax[rd] * 0.9 && P.cubierta != null) pon(i, P.cubierta, 1); } else if (P.sillin != null) pon(i, P.sillin, 1); } }   /* casi negro: cubiertas (fuera), radios; sillín y cinta */
    c.needsUpdate = true;
    if ((P.calcos || P.llantaLetras) && o.isSkinnedMesh && !g.userData.calcado) { g.userData.calcado = true; const atras = Object.keys(cen).find(r => /^Back_Wheel/.test(huesos[r] && huesos[r].name)), delante = Object.keys(cen).find(r => /^Front_Wheel/.test(huesos[r] && huesos[r].name)); pendientes.push(() => calcosBici(o, P, esCuadroV, atras != null ? cen[atras] : null, delante != null ? cen[delante] : null, Object.keys(cen).map(r => ({ c: cen[r], r: rmax[r] })))); } });
  for (const f of pendientes) try { f(); } catch(e) { log('3D: calcomanías: ' + e.message); } }
function extrasBici(g, u, P){ if (!P || !u.canyon) return; const negro = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide });
  const D = P.llantaDeco, perfil = D ? Math.max(P.perfil || 0, 0.05) : (P.perfil || 0);
  if (perfil) for (const r of u.canyon.ruedas) { const s = r.b.getWorldScale(new THREE.Vector3()).x || 1, R0 = 0.312, R1 = R0 - perfil, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), r.eje);
    /* v367 (Carlos: «la llanta la puedes decorar también… colores variados, a juego con el cuadro»): pegatinas en las dos caras de la llanta (la banda que se ve, de R0 − 4,8 cm a R0) */
    const B0 = R0 - 0.048, B1 = R0 - 0.009, ZL = 0.0135, eje = r.eje.clone().normalize();
    const cara = (geo, mat) => { for (const sg of [1, -1]) { const m = new THREE.Mesh(geo, mat); m.quaternion.copy(q); m.position.copy(eje).multiplyScalar(sg * ZL / s); r.b.add(m); } };
    const anillo = (ra, rb, col, a0 = 0, da = Math.PI * 2, seg = 48) => cara(new THREE.RingGeometry((B0 + (B1 - B0) * ra) / s, (B0 + (B1 - B0) * rb) / s, seg, 1, a0, da), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    const aro = new THREE.Mesh(new THREE.RingGeometry(R1 / s, R0 / s, 64), negro); aro.quaternion.copy(q); r.b.add(aro);
    if (D) { const cs = D.colores || [D.color];
      if (D.estilo === 'degradado') { const G = new THREE.RingGeometry(B0 / s, B1 / s, 64, 4), P2 = G.attributes.position, C = new Float32Array(P2.count * 3), c0 = new THREE.Color(D.colores[0]), c1 = new THREE.Color(D.colores[1]);
        for (let i = 0; i < P2.count; i++) { const rr = Math.hypot(P2.getX(i), P2.getY(i)) * s, t = Math.max(0, Math.min(1, (rr - B0) / (B1 - B0))), c = c0.clone().lerp(c1, D.alReves ? 1 - t : t); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
        G.setAttribute('color', new THREE.BufferAttribute(C, 3)); cara(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }));
        if (D.rotulo != null) [0, Math.PI].forEach(a0 => anillo(0.3, 0.7, D.rotulo, a0, Math.PI * 0.5, 24)); }
      else if (D.estilo === 'rotulos') [0, Math.PI * 0.62, Math.PI * 1.24].forEach((a0, k) => anillo(0.25, 0.75, cs[k % cs.length], a0, Math.PI * 0.38, 24));
      else if (D.estilo === 'bloques') for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) anillo(0.15, 0.85, cs[k % cs.length], k * Math.PI / 2 + 0.35 + j * 0.15, 0.11, 6);
      else if (D.estilo === 'franja') { anillo(0.55, 0.72, cs[0]); anillo(0.15, 0.24, cs[0]); }
      else if (D.estilo === 'mitad') anillo(0.0, 1.0, cs[0], 0, Math.PI, 32);
      continue; }
    if (P.rotulo != null) for (const a0 of [0, Math.PI * 0.62, Math.PI * 1.24]) { const ro = new THREE.Mesh(new THREE.RingGeometry((R1 + perfil * 0.3) / s, (R1 + perfil * 0.62) / s, 24, 1, a0, Math.PI * 0.38), new THREE.MeshBasicMaterial({ color: P.rotulo, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); ro.quaternion.copy(q); r.b.add(ro); } }   /* tres rótulos por aro, como las letras de las llantas */
  if (P.bidones && u.bb) { const bb = u.bb, V = (y, z) => new THREE.Vector3(0, y, z), dir = (a, b) => b.clone().sub(a);
    const tubos = [[bb, V(0.74, 0.40)], [bb, V(0.80, -0.16)]], mat = new THREE.MeshStandardMaterial({ color: P.bidones, roughness: 0.5 }), tapa = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.6 });
    tubos.slice(0, P.dosBidones ? 2 : 1).forEach(([a, b], k) => { const d = dir(a, b), L = d.length(); d.normalize(); const n = new THREE.Vector3(0, d.z, -d.y).multiplyScalar(k === 0 ? 1 : -1), c = a.clone().addScaledVector(d, L * 0.42).addScaledVector(n, 0.05);
      const bo = new THREE.Group(), cu = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.17, 16), mat), ta = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.035, 12), tapa); ta.position.y = 0.1; bo.add(cu, ta); bo.position.copy(c); bo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); bo.traverse(o => { if (o.isMesh) o.castShadow = true; }); bo.userData.extraBici = true; g.add(bo); }); } }
const $ = id => document.getElementById(id);
const COLORES_CICLISTA = { maillot: 0x1f6feb, franja: 0xf0883e, culotte: 0x15181c, piel: 0xe0b48a, casco: 0xf2f2f2, cuadro: 0xf2f2f2, detalle: 0xda3633, zapatilla: 0x16181b };
function coloresRopa(u, k){ k = k || ropaDe(u); if (k === 'gusto') return ropaGusto(u); const r = Object.assign({}, ROPA[k] || {}); delete r.nombre; return r; }
function actualizarRodilla(m, a, k, b){
  const { N, S } = m.userData.barrido, pos = m.geometry.attributes.position, curva = new THREE.QuadraticBezierCurve3(a, k, b);
  const frente = k.clone().sub(a.clone().add(b).multiplyScalar(0.5)).normalize(), R0 = 0.0552, R1 = 0.046;   // la rodilla se mete dentro de la pierna: la superficie de la pierna manda   // 21-nov: mismo grosor que muslo y espinilla
  for (let i = 0; i <= N; i++) { const t = i / N; curva.getPoint(t, _rc); curva.getTangent(t, _rt); _rf.crossVectors(_rt, _rX).normalize();
    const sg = Math.sign(_rf.dot(frente)) || 1, base = R0 + (R1 - R0) * t - 0.007 * Math.sin(Math.PI * t), rotula = 0.008 * Math.pow(Math.sin(Math.PI * t), 2);
    for (let j = 0; j <= S; j++) { const th = j / S * Math.PI * 2, r = base + rotula * Math.max(0, Math.sin(th) * sg);
      _rq.copy(_rc).addScaledVector(_rX, Math.cos(th) * r).addScaledVector(_rf, Math.sin(th) * r); pos.setXYZ(i * (S + 1) + j, _rq.x, _rq.y, _rq.z); } }
  pos.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
const PIEL_TEX = (() => { if (!window.THREE) return null; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d');
  for (let j = 0; j < 128; j++) { const v = j / 127, b = 0.84 + 0.16 * Math.pow(Math.sin(Math.PI * v), 0.6); x.fillStyle = `rgb(${Math.round(255 * b)},${Math.round(250 * b)},${Math.round(246 * b)})`; x.fillRect(0, j, 4, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
function decorarClasica(env, cuadros, P){ if (!cuadros.length) return; env.updateMatrixWorld(true); const box = new THREE.Box3(); for (const o of cuadros) box.expandByObject(o); const sz = box.getSize(new THREE.Vector3()), base = new THREE.Color(P.cuadro != null ? P.cuadro : 0xffffff), wp = new THREE.Vector3();
  if (P.zonas || P.degradado || P.manchas) for (const o of cuadros) { const g = o.geometry.clone(), pos = g.attributes.position, col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) { wp.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const c = new THREE.Color(colorPintura(P, (wp.x - box.min.x) / sz.x, (wp.y - box.min.y) / sz.y, base)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.geometry = g; const m = o.material.clone(); m.vertexColors = true; m.color = new THREE.Color(0xffffff); o.material = m; }
  if (!P.calcos) return; const rc = new THREE.Raycaster(), cz = (box.min.z + box.max.z) / 2, L = sz.x;
  const tiro = (u, v, lado) => { const p = new THREE.Vector3(box.min.x + u * sz.x, box.min.y + v * sz.y, cz + lado * sz.z * 3); rc.set(p, new THREE.Vector3(0, 0, -lado)); const H = rc.intersectObjects(cuadros, false)[0]; if (!H) return null;
    const nn = H.face.normal.clone().transformDirection(H.object.matrixWorld); if (nn.z * lado < 0) nn.negate(); return H.point.clone().addScaledVector(nn, 0.0015 * L); };
  const P3 = [], C = [], tri = (A, B, Cc, col) => { for (const q of [A, B, Cc]) { P3.push(q.x, q.y, q.z); C.push(col.r, col.g, col.b); } };
  for (const k0 of P.calcos) { if (k0.en === 'horquilla') continue; const col = new THREE.Color(k0.color), k = k0.punto ? { punto: aClasica(k0.punto), r: k0.r * 0.6 } : { de: aClasica(k0.de), a: aClasica(k0.a), ancho: k0.ancho * 0.6, lado: (k0.lado || 0) * 0.5, trozos: k0.trozos };
    for (const lado of [1, -1]) {
      if (k.punto) { const [u0, v0] = k.punto, c0 = tiro(u0, v0, lado); if (!c0) continue; const N = 18, R = []; for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2; R.push(tiro(u0 + Math.cos(a) * k.r, v0 + Math.sin(a) * k.r * L / sz.y, lado)); }
        const c1 = c0.clone(); if (k0.r < 0.012) c1.z += lado * 0.0008 * L; for (let j = 0; j < N; j++) if (R[j] && R[j + 1]) { if (k0.r < 0.012) { R[j].z += lado * 0.0008 * L; } tri(c1, R[j], R[j + 1], col); } continue; }
      const [ua, va] = k.de, [ub, vb] = k.a, du = ub - ua, dv = (vb - va) * sz.y / L, lg = Math.hypot(du, dv) || 1, nu = -dv / lg, nv = du / lg, off = k.lado || 0, w = k.ancho / 2, M = 26;
      const borde0 = (s, q) => tiro(ua + du * s + nu * (off + q), va + (vb - va) * s + nv * (off + q) * L / sz.y, lado), borde = (s, q) => borde0(s, q) || borde0(s, q * 0.6) || borde0(s, q * 0.3);   /* si la raya es más ancha que el tubo, se estrecha */
      let prev = null; for (let j = 0; j <= M; j++) { const s = j / M, hueco = k.trozos && (Math.floor(s * k.trozos * 2) % 2 === 1), A = borde(s, -w), B = borde(s, w); if (prev && A && B && prev[0] && prev[1] && !hueco) { tri(prev[0], prev[1], B, col); tri(prev[0], B, A, col); } prev = [A, B]; } } }
  if (!P3.length) return; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.computeVertexNormals();
  const dm = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); dm.name = 'calcos'; const inv = new THREE.Matrix4().copy(env.matrixWorld).invert(); G.applyMatrix4(inv); env.add(dm); }
function calcosBici(o, P, tipo, rAtras, rDelante, ruedas){ const esC = tipo.map(x => x === 1 ? 1 : 0); const g = o.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bb = new THREE.Box3(), t = new THREE.Vector3(), cf = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < pos.count; i++) if (esC[i]) { t.fromBufferAttribute(pos, i); bb.expandByPoint(t); cf.add(t); n++; } if (!n) return; cf.divideScalar(n);
  const sz = bb.getSize(new THREE.Vector3()), ej = ['x', 'y', 'z'].sort((a, b) => sz[b] - sz[a]), eL = ej[0], eH = ej[1], eW = ej[2];
  const sL = rAtras && rDelante ? Math.sign(rDelante[eL] - rAtras[eL]) || 1 : 1, sH = Math.sign(cf[eH] - (rAtras ? rAtras[eH] : cf[eH] - 1)) || 1;
  const enMalla = (u, v) => { const p = new THREE.Vector3(); p[eL] = sL > 0 ? bb.min[eL] + u * sz[eL] : bb.max[eL] - u * sz[eL]; p[eH] = sH > 0 ? bb.min[eH] + v * sz[eH] : bb.max[eH] - v * sz[eH]; return p; };
  const malla = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster(), L = sz[eL];
  const tiroM = (p0, lado, cl) => { const p = p0.clone(), d = new THREE.Vector3(); p[eW] = cf[eW] + lado * sz[eW] * 3; d[eW] = -lado; rc.set(p, d); const H = rc.intersectObject(malla, false).find(h => tipo[h.face.a] === cl); if (!H) return null;
    const nn = H.face.normal.clone(); if (nn[eW] * lado < 0) nn.negate(); return { p: H.point.clone().addScaledVector(nn, 0.0015 * L), a: H.face.a }; };
  let clase = 1; const tiro = (u, v, lado) => { if (clase !== 1) return tiroM(enMalla(u, v), lado, clase); const p = enMalla(u, v), d = new THREE.Vector3(); p[eW] = cf[eW] + lado * sz[eW] * 3; d[eW] = -lado; rc.set(p, d); const H = rc.intersectObject(malla, false).find(h => esC[h.face.a]); if (!H) return null;
    const nn = H.face.normal.clone(); if (nn[eW] * lado < 0) nn.negate(); return { p: H.point.clone().addScaledVector(nn, 0.0015 * L), a: H.face.a }; };
  const P3 = [], SI = [], SW = [], C = [], tri = (A, B, Cc, col) => { for (const q of [A, B, Cc]) { P3.push(q.p.x, q.p.y, q.p.z); SI.push(si.getX(q.a), si.getY(q.a), si.getZ(q.a), si.getW(q.a)); SW.push(sw.getX(q.a), sw.getY(q.a), sw.getZ(q.a), sw.getW(q.a)); C.push(col.r, col.g, col.b); } };
  /* v365: letras de la llanta (bloques claros en el aro, como las ruedas Enve); giran con la rueda porque toman su hueso */
  if (P.llantaLetras && ruedas) for (const R of ruedas) { const col = new THREE.Color(P.llantaLetras), dir = a => { const q = new THREE.Vector3(); q[eL] = Math.cos(a); q[eH] = Math.sin(a); return q; };
    for (const lado of [1, -1]) { let r0 = null, r1 = null; for (let s = 0.35; s <= 1.0; s += 0.01) { if (tiroM(R.c.clone().addScaledVector(dir(0.3), R.r * s), lado, 4)) { if (r0 == null) r0 = s; r1 = s; } } if (r0 == null) continue;
      const ra = R.r * (r0 + (r1 - r0) * 0.2), rb = R.r * (r0 + (r1 - r0) * 0.8);
      for (let b = 0; b < 4; b++) { const a0 = b * Math.PI / 2 + 0.35, a1 = a0 + 0.42, N = 10; let prev = null;
        for (let j = 0; j <= N; j++) { const a = a0 + (a1 - a0) * j / N, A = tiroM(R.c.clone().addScaledVector(dir(a), ra), lado, 4), B = tiroM(R.c.clone().addScaledVector(dir(a), rb), lado, 4); if (prev && A && B && prev[0] && prev[1] && j % 3 !== 0) { tri(prev[0], prev[1], B, col); tri(prev[0], B, A, col); } prev = [A, B]; } } } }
  for (const k of (P.calcos || [])) { const col = new THREE.Color(k.color); clase = k.en === 'horquilla' ? 3 : 1;
    for (const lado of [1, -1]) {
      if (k.punto) { const [u0, v0] = k.punto, c0 = tiro(u0, v0, lado); if (!c0) continue; const N = 18, R = []; for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2; R.push(tiro(u0 + Math.cos(a) * k.r, v0 + Math.sin(a) * k.r * L / sz[eH], lado)); }
        const c1 = { p: c0.p.clone(), a: c0.a }; if (k.r < 0.012) { const nn = new THREE.Vector3(); nn[eW] = lado; c1.p.addScaledVector(nn, 0.0008 * L); }
        for (let j = 0; j < N; j++) if (R[j] && R[j + 1]) { if (k.r < 0.012) { R[j].p.addScaledVector(new THREE.Vector3().subVectors(c1.p, c0.p), 1); } tri(c1, R[j], R[j + 1], col); } continue; }
      const [ua, va] = k.de, [ub, vb] = k.a, du = ub - ua, dv = (vb - va) * sz[eH] / L, lg = Math.hypot(du, dv), nu = -dv / lg, nv = du / lg, off = k.lado || 0, w = k.ancho / 2, M = 26;
      const borde = (s, q) => tiro(ua + du * s + nu * (off + q), va + (vb - va) * s + nv * (off + q) * L / sz[eH], lado);
      let prev = null; for (let j = 0; j <= M; j++) { const s = j / M, hueco = k.trozos && (Math.floor(s * k.trozos * 2) % 2 === 1), A = borde(s, -w), B = borde(s, w); if (prev && A && B && prev[0] && prev[1] && !hueco) { tri(prev[0], prev[1], B, col); tri(prev[0], B, A, col); } prev = [A, B]; } } }
  if (!P3.length) return; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); G.computeVertexNormals();
  const dm = new THREE.SkinnedMesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); dm.name = 'calcos'; dm.position.copy(o.position); dm.quaternion.copy(o.quaternion); dm.scale.copy(o.scale); dm.frustumCulled = false; dm.castShadow = false;
  o.parent.add(dm); dm.bind(o.skeleton, o.bindMatrix); }
function ropaDe(u){ let k = 'mia'; try { k = localStorage.getItem('simulador-ropa-' + u) || 'mia'; } catch(e) {} return ROPA[k] ? k : 'mia'; }
function ropaGusto(u){ let c = null; try { c = JSON.parse(localStorage.getItem('simulador-ropa-color-' + u) || 'null'); } catch(e) {} return c || { maillot: 0x1f6feb, franja: 0xf0883e, culotte: 0x15181c }; }
const ROPA = {
  mia:     { nombre: 'La tuya de siempre' },
  lima:    { nombre: 'Azul y verde lima', maillot: 0x0a2f6b, franja: 0x9be22d, culotte: 0x0a1a3a },
  rosa:    { nombre: 'Maglia rosa', maillot: 0xf3a0c0, franja: 0x1c1c1c, culotte: 0x15181c },
  amarillo:{ nombre: 'Amarillo de líder', maillot: 0xf7d417, franja: 0x1c1c1c, culotte: 0x15181c, detalle: 0xf7d417 },
  verde:   { nombre: 'Verde de esprínter', maillot: 0x2fae4a, franja: 0xffffff, culotte: 0x15181c },
  blanco:  { nombre: 'Blanco y rojo', maillot: 0xf4f4f4, franja: 0xd21f2b, culotte: 0x15181c, detalle: 0xd21f2b },
  naranja: { nombre: 'Naranja vasco', maillot: 0xf27a1a, franja: 0x1c1c1c, culotte: 0x15181c },
  celeste: { nombre: 'Celeste', maillot: 0x6ec6ea, franja: 0x0d3b66, culotte: 0x0d2240 },
  burdeos: { nombre: 'Burdeos y oro', maillot: 0x7a1830, franja: 0xe8c15a, culotte: 0x2a0d16, detalle: 0xe8c15a },
  espana:  { nombre: 'Roja y gualda', maillot: 0xc60b1e, franja: 0xffc400, culotte: 0x15181c, detalle: 0xffc400 },
  negro:   { nombre: 'Negro total', maillot: 0x1b1d21, franja: 0x5a5f66, culotte: 0x111317, casco: 0x1b1d21 },
  invierno:{ nombre: 'Invierno (gris y turquesa)', maillot: 0x4a5560, franja: 0x2ec4b6, culotte: 0x15181c },
  gusto:   { nombre: 'A tu gusto' } };
function colorPintura(P, u, v, base){ if (P.zonas) for (const [u0, u1, v0, v1, hx] of P.zonas) if (u >= u0 && u <= u1 && v >= v0 && v <= v1) return hx;
  if (P.degradado) { const [au, av] = P.dirDeg || [1, 0], lo = Math.min(0, au) + Math.min(0, av), hi = Math.max(0, au) + Math.max(0, av), t = Math.max(0, Math.min(1, (au * u + av * v - lo) / ((hi - lo) || 1))), D = P.degradado, x = t * (D.length - 1), k = Math.min(D.length - 2, Math.floor(x)); return new THREE.Color(D[k]).lerp(new THREE.Color(D[k + 1]), x - k); }
  if (P.manchas) { const cu = Math.floor(u * 22 + v * 7), cv = Math.floor(v * 9 - u * 3), hs = Math.abs(Math.sin(cu * 127.1 + cv * 311.7) * 43758.5453) % 1; return hs < 0.42 ? base : P.manchas[Math.floor((hs - 0.42) / 0.58 * P.manchas.length)]; }
  return base; }
function aClasica(p){ let mejor = null; for (const k in TUBOS_AERO) { const [A, B] = TUBOS_AERO[k], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / L2)), qx = A[0] + dx * t, qy = A[1] + dy * t, d = Math.hypot(p[0] - qx, p[1] - qy);
    if (!mejor || d < mejor.d) { const L = Math.sqrt(L2), s = ((p[0] - A[0]) * -dy + (p[1] - A[1]) * dx) / L; mejor = { k, t, s, d }; } }
  const [A, B] = TUBOS_CLASICA[mejor.k], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), s = mejor.s * 0.5; return [A[0] + dx * mejor.t - dy / L * s, A[1] + dy * mejor.t + dx / L * s]; }
const TUBOS_AERO = { diag: [[0.50, 0.24], [0.77, 0.65]], sup: [[0.30, 0.78], [0.80, 0.84]], sillin: [[0.40, 0.18], [0.29, 0.78]], dir: [[0.84, 0.65], [0.85, 0.90]], vaina: [[0.04, 0.14], [0.38, 0.06]] };
const TUBOS_CLASICA = { diag: [[0.443, 0.16], [0.707, 0.64]], sup: [[0.29, 0.705], [0.72, 0.825]], sillin: [[0.34, 0.15], [0.28, 0.68]], dir: [[0.745, 0.63], [0.75, 0.83]], vaina: [[0.04, 0.13], [0.30, 0.065]] };
  async function hacer() { if (!(window.RECURSOS_SIM && RECURSOS_SIM.bici)) { try { await cargarScript('recursos/bici.js?v=R76'); } catch (e) {} }
    const g = await conCanyon(hacerCiclista()); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); g.updateMatrixWorld(true); { const bb = new THREE.Box3().setFromObject(g); if (isFinite(bb.min.y)) g.position.y = -bb.min.y; }   /* el fondo de las ruedas, justo en la base */ g.userData.usuario = USUARIO; return g; }
  /* piernas al ritmo de la cadencia y ruedas según lo avanzado (como el viejo) */
  function animar(g, cad, avance, dt) { const u = g.userData; if (!u) return; u.giro = (u.giro || 0) + cad / 60 * Math.PI * 2 * dt; try { posarPiernas(g); } catch (e) {}
    for (const r of (u.ruedas || [])) r.rotation.x += Math.max(0, avance) / 0.335; try { girarCanyon(u, Math.max(0, avance)); } catch (e) {} }
  return { hacer, animar, usuario: () => USUARIO,
    /* 10-dic: para los bots del motor de grupo (grupo-motor.js), las mismas piezas del viejo */
    hacerCiclista, conCanyon, posarPiernas, girarCanyon, biciDe, COLORES_CICLISTA, USUARIOS,
    /* 12-dic: para el garaje (garaje-motor.js) y para que el tipo de bici cuente en carrera (grupo-motor.js) */
    BICIS, ROPA, ropaDe, ropaGusto, coloresRopa, coloresUsuario, U: () => U, cargarBici: async () => { if (!(window.RECURSOS_SIM && RECURSOS_SIM.bici)) { try { await cargarScript('recursos/bici.js?v=R76'); } catch (e) {} } } };
})();
