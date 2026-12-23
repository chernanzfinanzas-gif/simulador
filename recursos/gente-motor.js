/* 10-dic (Carlos: «a la gente la puedes redondear un poco como a los muñecos ciclistas?»): las caras planas dejaban ver las aristas; en cada punto donde se juntan
   varias caras se promedia la luz (sin cambiar la forma): se ven redondeadas. Sólo entre caras de menos de 60° entre sí, para no emborronar pliegues marcados */
function suavizarGente(g) { try { const P = g.attributes.position.array, N = g.attributes.normal.array, M = new Map(), n = P.length / 3, cos60 = 0.5;
  for (let i = 0; i < n; i++) { const k = Math.round(P[3 * i] * 500) + ',' + Math.round(P[3 * i + 1] * 500) + ',' + Math.round(P[3 * i + 2] * 500); let L = M.get(k); if (!L) M.set(k, L = []); L.push(i); }
  const out = new Float32Array(N.length);
  for (const L of M.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) { const d = N[3 * i] * N[3 * j] + N[3 * i + 1] * N[3 * j + 1] + N[3 * i + 2] * N[3 * j + 2]; if (d >= cos60) { x += N[3 * j]; y += N[3 * j + 1]; z += N[3 * j + 2]; } } const l = Math.hypot(x, y, z) || 1; out[3 * i] = x / l; out[3 * i + 1] = y / l; out[3 * i + 2] = z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); } catch (e) {} }
/* Personas para el simulador nuevo · 9-dic-2026
   Carlos: «por qué no cogemos a la gente del modelo viejo y las mejoramos? estaban mejor».
   Las del viejo (v358): las ocho personas de Quaternius («Animated Men/Women Characters», CC0, recursos/gente-q.js) congeladas en posturas
   (quietas en tres momentos de «Idle» y aplaudiendo en dos de «Clapping») y vestidas con colores al azar (camisa, pantalón, piel, pelo).
   Mejora: cada figura congelada se cuece en UNA pieza con el color en los vértices (dos vestidos por figura), para pintar cientos con muy pocas llamadas.
   GENTE.cargar() → Promise de plantillas { geo, alto, k, pose }; GENTE.listas → las plantillas si ya están. */
(function () {
  const ROPA = [0x2f4b7c, 0xa8322a, 0x2e7d4f, 0xc9a227, 0x6c3f8e, 0x34495e, 0xd9772b, 0xe8e6e0, 0x1f8a7a, 0x7f8c8d, 0x9b2335, 0x3b5f8a, 0xd4c3a3, 0x4a4a4a],
    PANT = [0x1d2633, 0x2b2b2b, 0x3a4f6e, 0x5c4a36, 0x6b6b66, 0x223a5e, 0xb9ab8c], PIEL = [0xf1c9a5, 0xe8b98f, 0xd9a273, 0xc68642, 0x8d5524], PELO = [0x1a120c, 0x2b1d12, 0x4a3020, 0x6b4a2a, 0x8c8279, 0xc9b28a];
  const POSES = [['Idle', 0.1], ['Idle', 0.45], ['Idle', 0.8], ['Clapping', 0.2], ['Clapping', 0.65]];
  let prom = null;
  const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  const script = src => new Promise((ok, mal) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => mal(new Error('no carga ' + src)); document.head.appendChild(e); });
  function colorDe(nombre, rnd, elegido) { if (elegido.has(nombre)) return elegido.get(nombre); const az = L => L[Math.floor(rnd() * L.length)]; let c = null;
    if (/Skin/i.test(nombre)) c = az(PIEL); else if (/Pant/i.test(nombre)) c = az(PANT); else if (/Shirt|Dress|Jacket|Tank/i.test(nombre)) c = az(ROPA); else if (/^Hair$/i.test(nombre)) c = az(PELO); else if (/Shoe/i.test(nombre)) c = 0x1e1e1e;
    elegido.set(nombre, c); return c; }
  /* congela la persona k en la postura (pose, t) y la cuece en una pieza con colores; dos vestidos */
  function cocer(gl, k, pose, t, rnd, nVest) {
    const o = gl.scene, mez = new THREE.AnimationMixer(o), cl = gl.animations.find(a => a.name === pose) || gl.animations.find(a => a.name === 'Idle');
    if (cl) { mez.stopAllAction(); const ac = mez.clipAction(cl); ac.play(); mez.setTime(cl.duration * t); }
    o.updateMatrixWorld(true); const v = new THREE.Vector3(), trozos = [], bb = new THREE.Box3();
    o.traverse(m => { if (!m.isMesh) return; if (m.isSkinnedMesh) m.skeleton.update(); const g0 = m.geometry, p = g0.attributes.position, pos = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); pos.set([v.x, v.y, v.z], i * 3); bb.expandByPoint(v); }
      const idx = g0.index ? g0.index.array : null, mats = [].concat(m.material), grupos = g0.groups.length ? g0.groups : [{ start: 0, count: idx ? idx.length : p.count, materialIndex: 0 }];
      for (const G of grupos) { const mat = mats[G.materialIndex] || mats[0], tri = []; for (let i = G.start; i < G.start + G.count; i++) tri.push(idx ? idx[i] : i); trozos.push({ pos, tri, mat }); } });
    if (cl) mez.stopAllAction();
    const alto = bb.max.y - bb.min.y, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2, s = (/^Female/.test(k) ? 1.66 : 1.76) / (alto || 1), out = [];
    for (let vv = 0; vv < nVest; vv++) { const elegido = new Map(); let n = 0; for (const T of trozos) n += T.tri.length;
      const P = new Float32Array(n * 3), C = new Float32Array(n * 3), col = new THREE.Color(); let q = 0;
      for (const T of trozos) { const nm = T.mat.name || '', hx = colorDe(nm, rnd, elegido); if (hx != null) col.setHex(hx); else if (T.mat.color) col.copy(T.mat.color); else col.setHex(0xcccccc);
        for (const i of T.tri) { P[q * 3] = (T.pos[i * 3] - cx) * s; P[q * 3 + 1] = (T.pos[i * 3 + 1] - bb.min.y) * s; P[q * 3 + 2] = (T.pos[i * 3 + 2] - cz) * s; C[q * 3] = col.r; C[q * 3 + 1] = col.g; C[q * 3 + 2] = col.b; q++; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); suavizarGente(g); g.computeBoundingSphere();
      out.push({ geo: g, alto: alto * s, k, pose, tags: pose === 'Idle' ? ['publico', 'pueblo'] : ['animo'] }); }
    return out; }

  /* 9-dic (Carlos: «seguir con las posturas del paquete, las personas de sketchfab, ponerlas en pueblo y alguna en puntos cualquiera de la carretera»):
     recursos/gente-poses.js — «Posed Background Characters» de Quaternius (8 posturas × hombre/mujer, 4 peinados) y «Low Poly People» de Denys Almaral (Sketchfab, 8 personas) */
  const ETQ = { Standing: ['publico', 'pueblo'], Standing_Hips: ['publico', 'pueblo'], LookingUp: ['publico', 'pueblo'], Standing_Waving: ['animo', 'publico'], Standing_CoveringEyes: ['animo'],
    Walking: ['pueblo', 'carretera'], Running: ['carretera'], Sitting_Cheering: ['sentado'] };
  const dec16 = b => { const u = new Uint8Array(b64(b)); return new Int16Array(u.buffer, 0, u.length >> 1); }, dec8 = b => new Uint8Array(b64(b));
  async function cargarPoses(L, rnd) {
    if (!(window.RECURSOS_SIM && RECURSOS_SIM.gentePoses)) await script('recursos/gente-poses.js?v=GP1');
    const D = RECURSOS_SIM.gentePoses, col = new THREE.Color();
    for (const f of D.posed) { const tags = ETQ[f.p]; if (!tags) continue; const cv = dec16(f.cuerpo.v), cm = dec8(f.cuerpo.m);
      for (let ip = 0; ip < f.pelos.length; ip++) { const hv = dec16(f.pelos[ip].v), hm = dec8(f.pelos[ip].m);
        for (let vv = 0; vv < 2; vv++) { const az = L2 => L2[Math.floor(rnd() * L2.length)], tono = [az(PIEL), az(ROPA), az(PANT), 0x1e1e1e, az(PELO), az(ROPA)];
          const nT = (cv.length + hv.length) / 3, P = new Float32Array(nT * 3), C = new Float32Array(nT * 3); let q = 0;
          for (const [V, M] of [[cv, cm], [hv, hm]]) for (let i = 0; i < V.length / 3; i++) { P[q * 3] = V[i * 3] / 1000; P[q * 3 + 1] = V[i * 3 + 1] / 1000; P[q * 3 + 2] = V[i * 3 + 2] / 1000; col.setHex(tono[M[Math.floor(i / 3)]] || 0xcccccc); C[q * 3] = col.r; C[q * 3 + 1] = col.g; C[q * 3 + 2] = col.b; q++; }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); suavizarGente(g); g.computeBoundingSphere();
          L.push({ geo: g, alto: f.h, k: f.n, pose: f.p, tags }); } }
      await new Promise(r => setTimeout(r, 0)); }
    for (const f of D.low) { const V = dec16(f.v), Cc = dec8(f.c), n = V.length / 3, P = new Float32Array(n * 3), C = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) { P[i] = V[i] / 1000; C[i] = Math.pow(Cc[i] / 255, 2.2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); suavizarGente(g); g.computeBoundingSphere();
      L.push({ geo: g, alto: f.h, k: f.n, pose: 'low', tags: f.nino ? ['pueblo'] : ['publico', 'pueblo'] }); } }
  function cargar() { if (prom) return prom; prom = (async () => {
      if (!(window.RECURSOS_SIM && RECURSOS_SIM.genteQ)) await script('recursos/gente-q.js?v=Q1');
      if (typeof GLTFLoaderSim === 'undefined') throw new Error('sin GLTFLoaderSim');
      let sem = 11; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, L = [];
      for (const [k, d] of Object.entries(RECURSOS_SIM.genteQ)) { const gl = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64(d.glb), '', ok, mal));
        for (const [pose, t] of POSES) for (const f of cocer(gl, k, pose, t, rnd, 2)) L.push(f);
        await new Promise(r => setTimeout(r, 0)); }
      try { await cargarPoses(L, rnd); } catch (e) { GENTE.errorPoses = String(e).slice(0, 200); }
      GENTE.listas = L; return L; })().catch(e => { GENTE.error = String(e).slice(0, 200); prom = null; return null; }); return prom; }
  const MAT = () => GENTE._mat || (GENTE._mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  /* pone personas: lista de [x, y, z, dx, dy, escala, azar, animo] (dx, dy: hacia dónde miran, en el mapa) → grupo con una pieza repetida por plantilla */
  function poner(personas, tipo) { const L = GENTE.listas; if (!L || !L.length) return null; const G = new THREE.Group(); G.name = 'personas'; const porT = new Map(), idx = t => L.map((f, i) => (f.tags || []).includes(t) ? i : -1).filter(i => i >= 0), base = idx(tipo || 'publico'), animo = idx('animo');
    for (const p of personas) { const M = p[7] && animo.length && !p[8] ? animo : base.length ? base : L.map((f, i) => i), i = M[Math.floor(p[6] * 9973) % M.length];
      if (!porT.has(i)) porT.set(i, []); porT.get(i).push(p); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
    for (const [i, ps] of porT) { const im = new THREE.InstancedMesh(L[i].geo, MAT(), ps.length);
      ps.forEach((p, j) => { e.set(0, Math.atan2(p[3], -p[4]), 0); q.setFromEuler(e); sc.setScalar(p[5]); m4.compose(new THREE.Vector3(p[0], p[2], -p[1]), q, sc); im.setMatrixAt(j, m4); });
      im.castShadow = true; im.frustumCulled = false; G.add(im); }
    return G; }

  /* gente por el mundo: en las aceras y plazas de los pueblos (a menos de 250 m de la bici) y, de vez en cuando, alguien junto a la carretera (andando, corriendo o parado).
     Siempre en el mismo sitio (por posición), y se rehace cuando la bici avanza 120 m */
  /* 22-dic: uno de cada siete paseantes lleva perro: pieza sencilla de cajas, en tres colores, con la correa */
  let GPE = null; function geoPerro(c1, c2) { const P = [], C = [], a = new THREE.Color(c1), b = new THREE.Color(c2), n = new THREE.Color(0x15110e), caja = (x, y, z, sx, sy, sz, c, inc = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); if (inc) g.rotateX(inc); g.translate(x, y, z); const q = g.attributes.position.array; for (let i = 0; i < q.length; i += 3) { P.push(q[i], q[i + 1], q[i + 2]); C.push(c.r, c.g, c.b); } };
    caja(0, .40, 0, .19, .2, .52, a); caja(0, .36, .2, .2, .24, .16, b); caja(0, .52, .29, .13, .22, .14, a, .5); caja(0, .64, .38, .15, .14, .18, a); caja(0, .61, .5, .08, .07, .12, b); caja(0, .63, .565, .035, .03, .02, n); for (const s of [-1, 1]) { caja(s * .065, .72, .33, .045, .09, .04, b); caja(s * .065, .15, .19, .055, .32, .06, a); caja(s * .065, .15, -.2, .055, .32, .07, a); caja(s * .045, .665, .475, .02, .02, .01, n); } caja(0, .54, -.32, .045, .045, .24, a, .75);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
  function perros(L) { const Q = L.filter(p => azar(p[0] * 1.7, p[1] * .9) < 0.15).slice(0, 60); if (!Q.length) return null; GPE = GPE || [[0xb98a55, 0xe2c79c], [0x2b2622, 0x7a5330], [0xe6e0d4, 0xb9a98e]].map(c => geoPerro(...c)); const G = new THREE.Group(), T = [[], [], []], co = []; G.name = 'perros';
    for (const p of Q) { const l = Math.hypot(p[3], p[4]) || 1, fx = p[3] / l, fy = p[4] / l, s = azar(p[1], p[0]) < .5 ? 1 : -1, x = p[0] - fy * .55 * s + fx * .35, y = p[1] + fx * .55 * s + fy * .35, z = piso(x, y, C5.sueloVis(x, y)); if (z == null || Math.abs(z - p[2]) > .25) continue; const zz = Math.max(z, p[2]); T[Math.floor(azar(x, y) * 3)].push([x, y, zz, Math.atan2(fx, -fy), .8 + azar(y, x) * .5]); co.push(p[0] - fy * .28 * s, p[2] + .85, -(p[1] + fx * .28 * s), x + fx * .15, zz + .5, -(y + fy * .15)); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); T.forEach((A, i) => { if (!A.length) return; const im = new THREE.InstancedMesh(GPE[i], MAT(), A.length); A.forEach((d, j) => { e.set(0, d[3], 0); q.setFromEuler(e); m.compose(new THREE.Vector3(d[0], d[2], -d[1]), q, new THREE.Vector3(d[4], d[4], d[4])); im.setMatrixAt(j, m); }); im.castShadow = true; im.frustumCulled = false; G.add(im); });
    if (co.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(co, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a1a14 })); l.frustumCulled = false; G.add(l); } GENTE.nPerros = T.reduce((s, a) => s + a.length, 0); return G; }
  const azar = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  /* 22-dic: sobre las aceras y calles nuevas de Madrid, a la altura de la losa y no a la del terreno */ function piso(x, y, z) { try { const h = window.ALTO_PISO && ALTO_PISO(x, y); return h != null ? h : z; } catch (e) { return z; } }
  const MUN = { g: null, x: null, y: null, pidiendo: false };
  /* 9-dic (Carlos: «pon mucha gente en puertos de montaña y ciudades grandes, menos gente a mitad de montaña y pueblos más pequeños y gente cada cierto tiempo en cualquier carretera»):
     pueblos según su tamaño; carretera muestreada cada 10 m: en un puerto (a menos de 250 m) gente a los dos lados casi seguido, hasta 400 m menguando; en subida (> 4 %) uno cada ~170 m;
     en cualquier otra carretera uno cada ~500 m. Si al lado del asfalto hay desnivel, se arrima al arcén en vez de descartarse (antes en ladera no salía nadie) */
  /* 23-dic (fluidez): medido, rehacer la gente paraba el dibujo 130-160 ms cada 60 m. Las calles lejanas se descartan de una vez por su recuadro y el resto se hace por partes de 5 ms por imagen */
  const lejosAr = (ar, X, Y, r) => { let b = ar._bbG; if (!b) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of ar.p) { if (q[0] < a0) a0 = q[0]; if (q[0] > a1) a1 = q[0]; if (q[1] < b0) b0 = q[1]; if (q[1] > b1) b1 = q[1]; } b = [a0, a1, b0, b1]; Object.defineProperty(ar, '_bbG', { value: b, enumerable: false }); } return b[0] > X + r || b[1] < X - r || b[2] > Y + r || b[3] < Y - r; };
  let enCurso = null; function rehacer(X, Y) { if (enCurso) return false; enCurso = rehacerG(X, Y); const paso = () => { const t0 = performance.now(); let q = null; try { do q = enCurso.next(); while (!q.done && performance.now() - t0 < 5); } catch (e) { enCurso = null; GENTE.errorMundo = String(e).slice(0, 200); return; } if (q.done) enCurso = null; else { let h = 0; const f = () => { if (!h) { h = 1; paso(); } }; requestAnimationFrame(f); setTimeout(f, 120); } }; paso(); return true; }
  function* rehacerG(X, Y) { const C5 = window.C5; if (!C5 || !C5._PDAT) return; const per = [], car = [], R2 = 450;   /* 14-dic (Carlos: «aparecen los muñecos de golpe en la calle»): en calles largas y rectas se veía a quien entraba a 130-250 m; ahora la gente se pone hasta 450 m y la lista se rehace cada 60 m */
    /* 9-dic tarde (Carlos: «la gente debería estar mirando la carretera, no dispersa en el pueblo»): en los pueblos, en la acera junto a la calle por donde pasa la red,
       a los dos lados y de cara a la calzada; más gente cuanto mayor es el pueblo (por la superficie de su parcela) */
    const parcela = (x, y) => { for (const P of C5._PDAT.values()) if (x >= P.x0 && x < P.x0 + P.nx && y >= P.y0 && y < P.y0 + P.ny) return P; return null; };
    try { const RA = C5.red().aristas; for (let e = 0; e < RA.length && per.length < 4000; e++) { if (lejosAr(RA[e], X, Y, R2 + 21)) continue; const Pp = RA[e].p; let acc = 0;
        for (let k = 1; k < Pp.length; k++) { yield; const A = Pp[k - 1], B = Pp[k], d = Math.hypot(B[0] - A[0], B[1] - A[1]); if (d < 0.1 || Math.min(Math.hypot(A[0] - X, A[1] - Y), Math.hypot(B[0] - X, B[1] - Y)) > R2 + 20) { acc += d; continue; }
          const tx = (B[0] - A[0]) / d, ty = (B[1] - A[1]) / d;
          for (let s0 = Math.ceil(acc / 4) * 4; s0 < acc + d; s0 += 4) { const u = (s0 - acc) / d, x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u; if (Math.hypot(x0 - X, y0 - Y) > R2) continue;
            const DB_ = MUN.dbP || (MUN.dbP = {}); DB_.pt = (DB_.pt || 0) + 1; const P = parcela(x0, y0); if (!P) { DB_.sinP = (DB_.sinP || 0) + 1; continue; } const area = P.nx * P.ny, prob = (C5.enMadrid && Math.hypot(x0 - 44998, y0 - 44325) < 3500) ? 0.5 : area > 1.5e6 ? 0.3 : area > 4e5 ? 0.18 : 0.08;
            let w = 3; try { const c = C5.carreteraCerca(x0, y0); if (c && c.w) w = c.w; } catch (e2) {} const zr = A[2] != null ? A[2] + (B[2] - A[2]) * u : null;
            for (const lado of [1, -1]) { const h = azar(e * 0.913 + lado * 7.7, s0 * 0.0173); if (h > prob) continue; MUN.dbP.pasa = (MUN.dbP.pasa || 0) + 1;
              for (const o of [w + 0.6 + azar(s0, e + lado) * 0.5, w + 0.5, w + 1.5]) { const x = x0 + ty * o * lado + tx * (azar(e, s0 + lado) - 0.5) * 3, y = y0 - tx * o * lado + ty * (azar(e, s0 + lado) - 0.5) * 3;
                const Q = parcela(x, y); if (Q && Q.tp) { const i = Math.floor(x - Q.x0), j = Math.floor(y - Q.y0), kk = j * Q.nx + i; if (Q.h[kk] < 0 || (Q.casa && Q.casa[kk])) { MUN.dbP.noAcera = (MUN.dbP.noAcera || 0) + 1; continue; } }   /* 15-dic: cualquier suelo libre junto a la calle (antes solo la acera marcada; en las piezas de Vicálvaro casi no la hay) */
                const z = C5.sueloVis(x, y); if (z == null || (zr != null && (z - zr > 1.5 || (C5.GENTE_BAJO_ACERA !== false ? zr - z > 0.2 : zr - z > 1.5)))) { MUN.dbP.noZ = (MUN.dbP.noZ || 0) + 1; continue; }   /* 16-dic (Carlos: persona «hundida»; «o se comprueba que apoye o se quita»): un sitio más de 20 cm por debajo de la calle de al lado queda bajo la acera de granito (plana a la altura de la calle) y la persona salía cortada; se descarta. Se apaga con C5.GENTE_BAJO_ACERA = false */
                try { if (C5.objetoEn && C5.objetoEn(x, y, 0.5)) { MUN.dbP.obj = (MUN.dbP.obj || 0) + 1; continue; } } catch (e3) {}   /* 18-dic (Carlos: «ese muñeco está dentro de un contenedor»): ni dentro de contenedores, coches aparcados, farolas o bancos */
                const jj = (azar(x, y) - 0.5) * 0.5;   /* de cara a la calzada, con un poco de giro */
                per.push([x, y, piso(x, y, z), -ty * lado + tx * jj, tx * lado + ty * jj, 0.95 + azar(x + 1, y) * 0.1, azar(x, y + 1), azar(y, x + 2) < 0.25]); break; } } } acc += d; } } } catch (e) { MUN.errPueblo = String(e).slice(0, 200); }
    const PUE = []; try { for (const o of (C5.guia || [])) if (o.t === 'puerto' && Math.hypot(o.xy[0] - X, o.xy[1] - Y) < 900) PUE.push(o.xy); } catch (e) {}
    const animo = []; MUN.dbg = { aristas: 0, puntos: 0, err: null };
    try { const RA = C5.red().aristas; for (let e = 0; e < RA.length && car.length + animo.length < 4000; e++) { if (lejosAr(RA[e], X, Y, 421)) continue; const Pp = RA[e].p; let acc = 0;
        for (let k = 1; k < Pp.length; k++) { yield; const A = Pp[k - 1], B = Pp[k], d = Math.hypot(B[0] - A[0], B[1] - A[1]); if (d < 0.1 || Math.min(Math.hypot(A[0] - X, A[1] - Y), Math.hypot(B[0] - X, B[1] - Y)) > 420) { acc += d; continue; }
          const pend = Math.abs((B[2] || 0) - (A[2] || 0)) / d;
          for (let s0 = Math.ceil(acc / 10) * 10; s0 < acc + d; s0 += 10) { const u = (s0 - acc) / d, x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u, tx = (B[0] - A[0]) / d, ty = (B[1] - A[1]) / d;
            if (Math.hypot(x0 - X, y0 - Y) > 400 || (C5.enPueblo && C5.enPueblo(x0, y0))) continue; MUN.dbg.puntos++;
            let dP = 1e9; for (const q of PUE) dP = Math.min(dP, Math.hypot(q[0] - x0, q[1] - y0));
            const enPuerto = dP < 400, fi_ = A[3], mad_ = C5.enMadrid && C5.enMadrid(x0, y0), pr = enPuerto ? (dP < 250 ? 0.9 : 0.9 * (400 - dP) / 150) : mad_ && fi_ === 0 ? 0.3 : mad_ && (fi_ === 2 || fi_ === 4) ? 0.12 : pend > 0.04 ? 0.06 : 0.02,   /* 15-dic: en la zona de Madrid, paseantes en paseos y carril bici (1 cada ~35 m) y en caminos (1 cada ~85 m) */ cuantos = enPuerto && dP < 250 ? 2 : 1;
            let w = 3; try { const c = C5.carreteraCerca(x0, y0); if (c && c.w) w = c.w; } catch (e2) {} const zr = A[2] != null ? A[2] + (B[2] - A[2]) * u : C5.sueloVis(x0, y0);
            for (let n = 0; n < cuantos; n++) { const h = azar(e * 0.7311 + n * 3.1, s0 * 0.0137); if (h > pr) continue; const lado = azar(s0 + n, e * 1.3) < 0.5 ? 1 : -1, sa = s0 + (azar(e, s0 + n) - 0.5) * 8;
              const xa = A[0] + tx * (sa - acc), ya = A[1] + ty * (sa - acc);
              let x = 0, y = 0, z = null; for (const o of [w + 1.6 + azar(s0, e + n) * (enPuerto ? 3 : 1.5), w + 0.9]) { const xx = xa + ty * o * lado, yy = ya - tx * o * lado, zz = C5.sueloVis(xx, yy); if (zz != null && (zr == null || (zz - zr < 2.5 && (C5.GENTE_BAJO_ACERA === false ? zr - zz < 2.5 : zr - zz < 0.2)))) { x = xx; y = yy; z = piso(xx, yy, zz); break; } }
              if (z == null) continue;
              if (enPuerto) { animo.push([x, y, z, -ty * lado, tx * lado, 0.95 + azar(x, y) * 0.1, azar(x, y), azar(y, x) < 0.35]); continue; }
              const anda = azar(e, s0) < 0.7, dir = azar(s0, e + 3) < 0.5 ? 1 : -1; car.push([x, y, z, anda ? tx * dir : -ty * lado, anda ? ty * dir : tx * lado, 0.95 + azar(x, y + 2) * 0.1, azar(x, y), false, anda]); } } acc += d; } } } catch (e) { MUN.dbg.err = String(e).slice(0, 200); }
    /* 15-dic (Carlos: «sale mucha gente en la salida pero luego muy poca»): las calles se recorrían por su orden en la red y el tope (320 en pueblos, 420 fuera) se gastaba en calles que no ves; ahora se juntan todos los sitios y se quedan los más cercanos a ti */
    const cerca_ = (L, n) => { if (L.length <= n) return L; L.sort((p, q) => Math.hypot(p[0] - X, p[1] - Y) - Math.hypot(q[0] - X, q[1] - Y)); return L.slice(0, n); };
    per.splice(0, per.length, ...cerca_(per, 320)); car.splice(0, car.length, ...cerca_(car, 300)); animo.splice(0, animo.length, ...cerca_(animo, 160));
    yield; const G = new THREE.Group(); G.name = 'gente por el mundo';
    const gp = per.length ? poner(per, 'pueblo') : null; if (gp) G.add(gp); yield;
    const andan = car.filter(c => c[8]), quietos = car.filter(c => !c[8]); const ga = andan.length ? poner(andan, 'carretera') : null, gq = quietos.length ? poner(quietos, 'publico') : null; if (ga) G.add(ga); if (gq) G.add(gq); const gn = animo.length ? poner(animo, 'publico') : null; if (gn) G.add(gn); try { const pr = perros([...per, ...car]); if (pr) G.add(pr); } catch (e) { MUN.errPerros = String(e).slice(0, 200); }
    if (MUN.g) { MUN.g.parent && MUN.g.parent.remove(MUN.g); } MUN.g = G; v3.escena.add(G); MUN.x = X; MUN.y = Y; GENTE.mundo = { dbP: MUN.dbP, pueblo: per.length, carretera: car.length, puerto: animo.length, dbg: MUN.dbg }; }
  setInterval(() => { try { if (!window.v3 || !window.Rodar || !Rodar.pos || !window.SIM_ESTADO || !SIM_ESTADO().rodando) return; if (window.GENTE_MUNDO === false) return;
      if (!GENTE.listas) { if (!MUN.pidiendo) { MUN.pidiendo = true; cargar(); } return; }
      const X = Rodar.pos.x, Y = Rodar.pos.y; let nm = 0; if (window.C5 && C5._PDAT) for (const P of C5._PDAT.values()) if (P._montado && X > P.x0 - 450 && X < P.x0 + P.nx + 450 && Y > P.y0 - 450 && Y < P.y0 + P.ny + 450) nm++; if (MUN.x == null || nm !== MUN.nm || Math.hypot(X - MUN.x, Y - MUN.y) > 60) { if (rehacer(X, Y)) MUN.nm = nm; }   /* 22-dic (Carlos: «no veo gente y decoración como perros»): si la primera pasada caía antes de llegar el barrio, las aceras se quedaban vacías hasta avanzar 60 m */ } catch (e) { GENTE.errorMundo = String(e).slice(0, 200); } }, 1500);
  window.GENTE = { cargar, poner, listas: null };
  /* 14-dic (Carlos: «en el segundo 21 de la ruta aparecen muchos muñecos en las aceras… de la nada»): los modelos de la gente solo se empezaban a cargar al arrancar a rodar
     y tardaban ~20 s; ahora se cargan en cuanto el simulador tiene su cargador, mientras se elige ruta */
  const pre = setInterval(() => { try { if (GENTE.listas || MUN.pidiendo) { clearInterval(pre); return; } if (window.GENTE_MUNDO === false || typeof GLTFLoaderSim === 'undefined' || !window.THREE) return; MUN.pidiendo = true; cargar(); clearInterval(pre); } catch (e) {} }, 1000);
})();
