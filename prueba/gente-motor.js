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
  const PLANOS = new WeakMap();   /* 23-dic: cada persona venía en ~100 trozos que comparten los mismos 5.500 puntos, y se recalculaban todos por cada trozo (6,5 s de carga): ahora se leen una vez y se calculan solo los puntos que usa el trozo */
  function cocer(gl, k, pose, t, rnd, nVest, mide) {
    const o = gl.scene, mez = new THREE.AnimationMixer(o), cl = gl.animations.find(a => a.name === pose) || gl.animations.find(a => a.name === 'Idle');
    if (cl) { mez.stopAllAction(); const ac = mez.clipAction(cl); ac.play(); mez.setTime(cl.duration * t); }
    const comp = new Map(), BUF = (n, a) => { let b = comp.get(a); if (!b) { b = new Float32Array(n); comp.set(a, b); } return b; }; o.updateMatrixWorld(true); const v = new THREE.Vector3(), trozos = [], bb = new THREE.Box3();
    o.traverse(m => { if (!m.isMesh) return; if (m.isSkinnedMesh) m.skeleton.update(); const g0 = m.geometry, p = g0.attributes.position, pos = BUF(p.count * 3, g0.attributes.position);
      /* 23-dic: las matrices de los huesos, una vez por figura y no por punto (cocer un perro paraba medio segundo) */
      const plano = (a, k) => { let H = PLANOS.get(a); if (!H) { H = hazPlano(a, k); PLANOS.set(a, H); } return H; }, hazPlano = (a, k) => { const n = a.count, r = new Float32Array(n * k), G = ['getX', 'getY', 'getZ', 'getW']; if (!a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === k) { r.set(a.array.subarray(0, n * k)); return r; } for (let c = 0; c < k; c++) { const F = G[c]; for (let i = 0; i < n; i++) r[i * k + c] = a[F](i); } return r; };
      const N = p.count, PL = plano(p, 3), ch = m.isSkinnedMesh && g0.attributes.skinIndex, SI = ch && plano(ch, 4), SW = ch && plano(g0.attributes.skinWeight, 4), nb = ch ? m.skeleton.bones.length : 1, HM = new Float32Array(nb * 16), M4 = new THREE.Matrix4();
      if (ch) m.skeleton.bones.forEach((b, k) => HM.set(M4.copy(m.matrixWorld).multiply(m.bindMatrixInverse).multiply(b.matrixWorld).multiply(m.skeleton.boneInverses[k]).multiply(m.bindMatrix).elements, k * 16)); else HM.set(m.matrixWorld.elements);
      let ax = Infinity, ay = Infinity, az_ = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity;
      const uso = g0.index ? new Set(g0.index.array) : null, IT = uso ? Uint32Array.from(uso) : null, NN = IT ? IT.length : N;
      for (let ii = 0; ii < NN; ii++) { const i = IT ? IT[ii] : ii, x = PL[i * 3], y = PL[i * 3 + 1], z = PL[i * 3 + 2]; let X = 0, Y = 0, Z = 0, su = 0;
        for (let k = 0; k < (ch ? 4 : 1); k++) { const w = ch ? SW[i * 4 + k] : 1; if (!w) continue; const e = (ch ? SI[i * 4 + k] : 0) * 16; if (e >= HM.length) continue; su += w; X += w * (HM[e] * x + HM[e + 4] * y + HM[e + 8] * z + HM[e + 12]); Y += w * (HM[e + 1] * x + HM[e + 5] * y + HM[e + 9] * z + HM[e + 13]); Z += w * (HM[e + 2] * x + HM[e + 6] * y + HM[e + 10] * z + HM[e + 14]); }
        if (su && Math.abs(su - 1) > .01) { X /= su; Y /= su; Z /= su; }
        pos[i * 3] = X; pos[i * 3 + 1] = Y; pos[i * 3 + 2] = Z; if (X < ax) ax = X; if (X > bx) bx = X; if (Y < ay) ay = Y; if (Y > by) by = Y; if (Z < az_) az_ = Z; if (Z > bz) bz = Z; }
      if (N) { bb.expandByPoint(v.set(ax, ay, az_)); bb.expandByPoint(v.set(bx, by, bz)); }
      const idx = g0.index ? g0.index.array : null, mats = [].concat(m.material), grupos = g0.groups.length ? g0.groups : [{ start: 0, count: idx ? idx.length : p.count, materialIndex: 0 }];
      for (const G of grupos) { const mat = mats[G.materialIndex] || mats[0], tri = []; for (let i = G.start; i < G.start + G.count; i++) tri.push(idx ? idx[i] : i); trozos.push({ pos, tri, mat }); } });
    if (cl) mez.stopAllAction();
    const alto = bb.max.y - bb.min.y, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2, s = (mide || (/^Female/.test(k) ? 1.66 : 1.76)) / (alto || 1), out = [];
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
  /* 23-dic: las figuras en postura no tenían cara: dos ojos, cejas y boca, pegados a la cabeza (se busca donde acaba el pelo) */
  function cara(P, C, hv, cv, pose, hombre) { if (/LookingUp|CoveringEyes/.test(pose)) return [P, C]; let top = -1e9, x0 = 1e9, x1 = -1e9; for (let i = 0; i < hv.length; i += 3) { top = Math.max(top, hv[i + 1]); x0 = Math.min(x0, hv[i]); x1 = Math.max(x1, hv[i]); } top /= 1000; const cx = (x0 + x1) / 2000;
    const frente = (x, y) => { let z = -1e9; for (let i = 0; i < cv.length; i += 9) { const a = [cv[i] / 1000, cv[i + 1] / 1000, cv[i + 2] / 1000], b = [cv[i + 3] / 1000, cv[i + 4] / 1000, cv[i + 5] / 1000], c = [cv[i + 6] / 1000, cv[i + 7] / 1000, cv[i + 8] / 1000]; const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u < 0 || v < 0 || u + v > 1) continue; z = Math.max(z, u * a[2] + v * b[2] + (1 - u - v) * c[2]); } return z; };
    const Q = [], K = [], pon = (x, y, w, h, c) => { const z = frente(x, y); if (z < -5) return; const g = new THREE.SphereGeometry(1, 7, 5).toNonIndexed(), q = g.attributes.position.array; for (let i = 0; i < q.length; i += 3) { Q.push(x + q[i] * w, y + q[i + 1] * h, z + q[i + 2] * .006); K.push(...c); } };
    const ye = top - (hombre ? .158 : .135); for (const s of [-1, 1]) { pon(cx + s * .034, ye, .0115, .0135, [.02, .015, .012]); pon(cx + s * .035, ye + .026, .019, .0045, [.05, .03, .02]); } pon(cx, ye - .068, .024, .005, [.30, .09, .08]);
    const P2 = new Float32Array(P.length + Q.length), C2 = new Float32Array(C.length + K.length); P2.set(P); P2.set(Q, P.length); C2.set(C); C2.set(K, C.length); return [P2, C2]; }
  async function cargarPoses(L, rnd) {
    if (!(window.RECURSOS_SIM && RECURSOS_SIM.gentePoses)) await script('recursos/gente-poses.js?v=GP1');
    const D = RECURSOS_SIM.gentePoses, col = new THREE.Color();
    for (const f of D.posed) { const tags = f.p === 'Sitting_Cheering' ? ['sentado'] : null; if (!tags) continue; const cv = dec16(f.cuerpo.v), cm = dec8(f.cuerpo.m);
      for (let ip = 0; ip < f.pelos.length; ip++) { const hv = dec16(f.pelos[ip].v), hm = dec8(f.pelos[ip].m);
        for (let vv = 0; vv < 2; vv++) { const az = L2 => L2[Math.floor(rnd() * L2.length)], tono = [az(PIEL), az(ROPA), az(PANT), 0x1e1e1e, az(PELO), az(ROPA)];
          const nT = (cv.length + hv.length) / 3; let P = new Float32Array(nT * 3), C = new Float32Array(nT * 3); let q = 0;
          for (const [V, M] of [[cv, cm], [hv, hm]]) for (let i = 0; i < V.length / 3; i++) { P[q * 3] = V[i * 3] / 1000; P[q * 3 + 1] = V[i * 3 + 1] / 1000; P[q * 3 + 2] = V[i * 3 + 2] / 1000; col.setHex(tono[M[Math.floor(i / 3)]] || 0xcccccc); C[q * 3] = col.r; C[q * 3 + 1] = col.g; C[q * 3 + 2] = col.b; q++; }
          try { [P, C] = cara(P, C, hv, cv, f.p, /^Male/.test(f.n)); } catch (e) { GENTE.errorCara = String(e).slice(0, 200); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); suavizarGente(g); g.computeBoundingSphere();
          L.push({ geo: g, alto: f.h, k: f.n, pose: f.p, tags }); await new Promise(r => setTimeout(r, 0)); } } }
    for (const f of []) { const V = dec16(f.v), Cc = dec8(f.c), n = V.length / 3, P = new Float32Array(n * 3), C = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) { P[i] = V[i] / 1000; C[i] = Math.pow(Cc[i] / 255, 2.2); }
      for (let i = 0; i < n * 3; i += 3) { const m = C[i] * .3 + C[i + 1] * .59 + C[i + 2] * .11, s = Math.max(C[i], C[i + 1], C[i + 2]) - Math.min(C[i], C[i + 1], C[i + 2]), k = s > .35 ? .5 : 1; for (let j = 0; j < 3; j++) C[i + j] = m + (C[i + j] - m) * k; }   /* 23-dic: camisas y zapatos fucsia, más apagados */
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); suavizarGente(g); g.computeBoundingSphere();
      L.push({ geo: g, alto: f.h, k: f.n, pose: 'low', tags: f.nino ? ['pueblo'] : ['publico', 'pueblo'] }); } }
  /* 29-dic (Carlos: «necesito dar a sus formas un aspecto más humano»; «haz más posturas, cambia la ropa»): recursos/gente-h.js, 18 personas con cuerpo de verdad («Universal Base Characters»
     de Quaternius, CC0), vestidas y en postura. Cada una trae la versión de lejos y la de cerca, el color de cada pieza por separado, y sale con tres vestidos */
  async function cargarHumanos(L, rnd) { if (!(window.RECURSOS_SIM && RECURSOS_SIM.genteH)) await script('recursos/gente-h.js?v=H2');
    const az = Q => Q[Math.floor(rnd() * Q.length)], hazGeo = (d, pal) => { const V = dec16(d.p), N = new Int8Array(b64(d.n)), K = dec8(d.k), S = dec8(d.s), n = V.length, P = new Float32Array(n), C = new Float32Array(n), cs = pal.map(h => new THREE.Color().setHex(h));
      for (let i = 0; i < n; i++) P[i] = V[i] / 1000; for (let i = 0; i < n / 3; i++) { const c = cs[K[(i / 3) | 0]], q = S[i] / 200; C[i * 3] = c.r * q; C[i * 3 + 1] = c.g * q; C[i * 3 + 2] = c.b * q; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; };
    for (const f of RECURSOS_SIM.genteH) { const nom = Object.keys(f.pal);
      for (let vv = 0; vv < (f.pose === 'bandera' ? 1 : 3); vv++) { const p = { ...f.pal }; if (vv) { if (p.cami != null) p.cami = az(ROPA); if (p.falda != null) p.falda = p.cami; if (p.pant != null) p.pant = az(PANT); if (p.chaq != null) p.chaq = az(ROPA); if (p.gorra != null) p.gorra = az(ROPA); if (p.franja != null) p.franja = az([0xf0ece0, 0xf0c419, 0x15171a, 0xd9482f]); p.piel = az(PIEL); const t = new THREE.Color().setHex(p.piel); if (p.labio != null) p.labio = new THREE.Color(t.r * .8, t.g * .52, t.b * .5).getHex(); p.pelo = p.ceja = az(PELO); }
        if (f.pose === 'pastor') Object.assign(p, { piel: f.pal.piel, labio: f.pal.labio, ...[{}, { cami: 0x4f5a4a, pant: 0x3a3a38, sombrero: 0x2c2a28, manta: 0x4a5a48, pelo: 0x2b1d12, ceja: 0x2b1d12 }, { cami: 0x7a6f5e, pant: 0x54483a, sombrero: 0x7a6748, manta: 0x6a5a4a, pelo: 0x6b655e, ceja: 0x6b655e }][vv] }); if (f.pose === 'pastor' && !vv) p.cami = f.pal.cami;
        const pal = nom.map(q => p[q]); L.push({ geo: hazGeo(f.lejos, pal), hazCerca: () => hazGeo(f.cerca, pal), alto: f.h, k: f.n, pose: f.pose, tags: f.tags, humano: true }); await new Promise(r => setTimeout(r, 0)); } } }
  function cargar() { if (prom) return prom; prom = (async () => {
      if (typeof GLTFLoaderSim === 'undefined') throw new Error('sin GLTFLoaderSim');
      let sem = 11; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, L = [];
      await cargarHumanos(L, rnd);
      try { await cargarPoses(L, rnd); } catch (e) { GENTE.errorPoses = String(e).slice(0, 200); }
      /* 23-dic (Carlos: «más grandes que los ciclistas»): medido, 48 cm de hombros y cabeza de 20 frente a 34 del torso del ciclista. Se afinan a lo ancho y al fondo; la altura baja un 3 % */
      for (const t of L) { if (t.humano) continue; const k = POSES.some(p => p[0] === t.pose) ? .80 : t.pose === 'low' ? .88 : /^Fem|^Wom/.test(t.k) ? .92 : .77; if (!t.fino) { t.fino = true; t.geo.scale(k * 1.1, .97 * 1.1, k * 1.1); t.geo.computeBoundingSphere(); t.alto *= .97 * 1.1;   /* 24-dic (Carlos: «haría un 10 % mayores a las personas») */ } }
      GENTE.listas = L; return L; })().catch(e => { GENTE.error = String(e).slice(0, 200); prom = null; return null; }); return prom; }
  const MAT = () => GENTE._mat || (GENTE._mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  /* 23-dic (Carlos: «muy cuadradas»): a menos de 45 m, la figura redondeada (cuatro veces más caras, recursos/redondea.js); más lejos, la sencilla. Se reparte cada 0,6 s; la redonda de cada figura se hace la primera vez que hace falta, una por turno */
  const LOD = new Set(), CERCA = 45; const v_ = new THREE.Vector3(), m_ = new THREE.Matrix4();
  function conDetalle(im, t, ps) { im.userData.lod = { t, n: ps.length, M: im.instanceMatrix.array.slice(), im2: null, est: new Uint8Array(ps.length) }; LOD.add(im); }
  function repartir() { if (!window.v3 || !v3.cam || !window.REDONDEA || GENTE.REDONDAS === false) return; const c = v3.cam.position; for (const im of LOD) { if (!im.parent) { LOD.delete(im); continue; } let raiz = im; while (raiz.parent) raiz = raiz.parent; if (!raiz.isScene) { if (!im.userData.lod.nace) im.userData.lod.nace = performance.now(); else if (performance.now() - im.userData.lod.nace > 60000) LOD.delete(im); continue; } im.userData.lod.nace = 0;
      const D = im.userData.lod; im.updateWorldMatrix(true, false); let cambia = false, hay = 0; const nue = new Uint8Array(D.n); for (let i = 0; i < D.n; i++) { v_.set(D.M[i * 16 + 12], D.M[i * 16 + 13], D.M[i * 16 + 14]).applyMatrix4(im.matrixWorld); if (v_.distanceTo(c) < (D.est[i] ? CERCA + 8 : CERCA)) { nue[i] = 1; hay++; } if (nue[i] !== D.est[i]) cambia = true; }
      if (!cambia) continue; if (hay && !D.t.geoR) { if (!D.t.pide) { D.t.pide = true; (D.t.hazCerca ? Promise.resolve().then(D.t.hazCerca) : REDONDEA_A(D.t.geo)).then(g => { D.t.geoR = g; }).catch(e => { GENTE.errorLod = String(e).slice(0, 200); }); } continue; }
      if (hay && !D.im2) { D.im2 = new THREE.InstancedMesh(D.t.geoR, im.material, D.n); D.im2.castShadow = im.castShadow; D.im2.frustumCulled = false; D.im2.position.copy(im.position); D.im2.quaternion.copy(im.quaternion); D.im2.scale.copy(im.scale); im.parent.add(D.im2); }
      D.est = nue; let a = 0, b = 0; for (let i = 0; i < D.n; i++) { m_.fromArray(D.M, i * 16); if (nue[i]) D.im2.setMatrixAt(b++, m_); else im.setMatrixAt(a++, m_); }
      im.count = a; im.visible = a > 0; im.instanceMatrix.needsUpdate = true; if (D.im2) { D.im2.count = b; D.im2.visible = b > 0; D.im2.instanceMatrix.needsUpdate = true; } } GENTE.redondas = [...LOD].reduce((s, im) => s + (im.userData.lod.im2 ? im.userData.lod.im2.count : 0), 0); }
  setInterval(() => { try { repartir(); } catch (e) { GENTE.errorLod = String(e).slice(0, 200); } }, 600);
  /* pone personas: lista de [x, y, z, dx, dy, escala, azar, animo] (dx, dy: hacia dónde miran, en el mapa) → grupo con una pieza repetida por plantilla */
  function poner(personas, tipo) { const L = GENTE.listas; if (!L || !L.length) return null; const G = new THREE.Group(); G.name = 'personas'; const porT = new Map(), idx = t => L.map((f, i) => (f.tags || []).includes(t) ? i : -1).filter(i => i >= 0), base = idx(tipo || 'publico'), animo = idx('animo');
    for (const p of personas) { const M = p[7] && animo.length && !p[8] ? animo : base.length ? base : L.map((f, i) => i), i = M[Math.floor(p[6] * 9973) % M.length];
      if (!porT.has(i)) porT.set(i, []); porT.get(i).push(p); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
    for (const [i, ps] of porT) { const im = new THREE.InstancedMesh(L[i].geo, MAT(), ps.length);
      ps.forEach((p, j) => { e.set(0, Math.atan2(p[3], -p[4]), 0); q.setFromEuler(e); sc.setScalar(p[5]); m4.compose(new THREE.Vector3(p[0], p[2], -p[1]), q, sc); im.setMatrixAt(j, m4); });
      im.castShadow = true; im.frustumCulled = false; G.add(im); conDetalle(im, L[i], ps); }
    return G; }

  /* gente por el mundo: en las aceras y plazas de los pueblos (a menos de 250 m de la bici) y, de vez en cuando, alguien junto a la carretera (andando, corriendo o parado).
     Siempre en el mismo sitio (por posición), y se rehace cuando la bici avanza 120 m */
  /* 22-dic: uno de cada siete paseantes lleva perro: pieza sencilla de cajas, en tres colores, con la correa */
  let GPE = null; function geoPerro(c1, c2) { const P = [], C = [], a = new THREE.Color(c1), b = new THREE.Color(c2), n = new THREE.Color(0x15110e), caja = (x, y, z, sx, sy, sz, c, inc = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); if (inc) g.rotateX(inc); g.translate(x, y, z); const q = g.attributes.position.array; for (let i = 0; i < q.length; i += 3) { P.push(q[i], q[i + 1], q[i + 2]); C.push(c.r, c.g, c.b); } };
    caja(0, .40, 0, .19, .2, .52, a); caja(0, .36, .2, .2, .24, .16, b); caja(0, .52, .29, .13, .22, .14, a, .5); caja(0, .64, .38, .15, .14, .18, a); caja(0, .61, .5, .08, .07, .12, b); caja(0, .63, .565, .035, .03, .02, n); for (const s of [-1, 1]) { caja(s * .065, .72, .33, .045, .09, .04, b); caja(s * .065, .15, .19, .055, .32, .06, a); caja(s * .065, .15, -.2, .055, .32, .07, a); caja(s * .045, .665, .475, .02, .02, .01, n); } caja(0, .54, -.32, .045, .045, .24, a, .75);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
  /* 23-dic: los perros de los paseantes, de verdad (Quaternius, los mismos del campo) en vez de cajas; si aún no han llegado, las cajas */
  let PQ = null, pidePQ = false; async function perrosQ() { if (pidePQ) return; pidePQ = true; try { if (!(window.RECURSOS_SIM && RECURSOS_SIM.animalesQ)) await script('recursos/animales-q.js'); let sem = 5; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, o = [];
      for (const [k, alto, tinte] of [['perro', .51, null], ['perroLobo', .66, null], ['perro', .47, { Main: 0x2a2520, Main_Light: 0x6a5238 }]]) { const d = RECURSOS_SIM.animalesQ[k]; if (!d) continue; const gl = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64(d.glb), '', ok, mal)); gl.scene.traverse(m => { if (!m.isMesh) return; for (const x of [].concat(m.material)) { if (tinte && tinte[x.name] != null) x.color.setHex(tinte[x.name]); } }); o.push(cocer(gl, k, 'Idle', .3, rnd, 1, alto)[0]); }
      if (o.length === 3) PQ = o; } catch (e) { GENTE.errorPerros = String(e).slice(0, 200); } }
  function perros(L) { perrosQ(); const Q = L.filter(p => azar(p[0] * 1.7, p[1] * .9) < 0.15).slice(0, 60); if (!Q.length) return null; GPE = GPE || [[0xb98a55, 0xe2c79c], [0x2b2622, 0x7a5330], [0xe6e0d4, 0xb9a98e]].map(c => geoPerro(...c)); const G = new THREE.Group(), T = [[], [], []], co = []; G.name = 'perros';
    for (const p of Q) { const l = Math.hypot(p[3], p[4]) || 1, fx = p[3] / l, fy = p[4] / l, s = azar(p[1], p[0]) < .5 ? 1 : -1, x = p[0] - fy * .55 * s + fx * .35, y = p[1] + fx * .55 * s + fy * .35, z = piso(x, y, C5.sueloVis(x, y)); if (z == null || Math.abs(z - p[2]) > .25) continue; const zz = Math.max(z, p[2]); T[Math.floor(azar(x, y) * 3)].push([x, y, zz, Math.atan2(fx, -fy), .8 + azar(y, x) * .5]); co.push(p[0] - fy * .28 * s, p[2] + .85, -(p[1] + fx * .28 * s), x + fx * .15, zz + (PQ ? .38 : .5), -(y + fy * .15)); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); T.forEach((A, i) => { if (!A.length) return; const im = new THREE.InstancedMesh(PQ ? PQ[i].geo : GPE[i], MAT(), A.length); A.forEach((d, j) => { e.set(0, d[3], 0); q.setFromEuler(e); m.compose(new THREE.Vector3(d[0], d[2], -d[1]), q, new THREE.Vector3(1, 1, 1).multiplyScalar(PQ ? .85 + (d[4] - .8) * .5 : d[4])); im.setMatrixAt(j, m); }); im.castShadow = true; im.frustumCulled = false; G.add(im); if (PQ) conDetalle(im, PQ[i], A); });
    if (co.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(co, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a1a14 })); l.frustumCulled = false; G.add(l); } GENTE.nPerros = T.reduce((s, a) => s + a.length, 0); return G; }
  /* 23-dic noche: gatos en los pueblos, parados junto a las casas (del modelo del zorro, menudos y con cuatro pelajes) */
  let GQ = null, pideG = false; async function gatosQ() { if (pideG) return; pideG = true; try { if (!(window.RECURSOS_SIM && RECURSOS_SIM.animalesQ)) await script('recursos/animales-q.js'); let sem = 9; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, o = [];
      const gl = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64(RECURSOS_SIM.animalesQ.zorro.glb), '', ok, mal));
      for (const T of [{ Main: 0x6f6a63, Main_Light: 0xe9e6df, Black: 0x4a4641, Grey: 0x35322e }, { Main: 0xc9813f, Main_Light: 0xf2e6d2, Black: 0xa8662e, Grey: 0x8a5426 }, { Main: 0x1a1918, Main_Light: 0x2b2927, Black: 0x121110, Grey: 0x121110 }, { Main: 0xe8e2d6, Main_Light: 0xf7f4ed, Black: 0x4a423a, Grey: 0x6b5f52 }]) { gl.scene.traverse(m => { if (m.isMesh) for (const x of [].concat(m.material)) if (T[x.name] != null) x.color.setHex(T[x.name]); }); o.push(cocer(gl, 'gato', 'Idle', .4, rnd, 1, .41)[0]); await new Promise(r => setTimeout(r, 0)); }
      GQ = o; } catch (e) { GENTE.errorGatos = String(e).slice(0, 200); } }
  function gatos(L) { gatosQ(); if (!GQ) return null; const T = [[], [], [], []]; let n = 0; for (const p of L) { if (n >= 14) break; if (azar(p[1] * 2.3, p[0] * .7) > .07) continue; const l = Math.hypot(p[3], p[4]) || 1; for (const d of [2.4, 1.6, 1]) { const x = p[0] - p[3] / l * d + p[4] / l * .9, y = p[1] - p[4] / l * d - p[3] / l * .9; if (C5.tejadoEn && C5.tejadoEn(x, y)) continue; const z = piso(x, y, C5.sueloVis(x, y)); if (z == null || Math.abs(z - p[2]) > .5) continue; T[Math.floor(azar(x, y) * 4)].push([x, y, z, azar(y, x) * 6.283]); n++; break; } }
    if (!n) return null; const G = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(.82, 1, .72); G.name = 'gatos'; T.forEach((A, i) => { if (!A.length) return; const im = new THREE.InstancedMesh(GQ[i].geo, MAT(), A.length); A.forEach((d, j) => { e.set(0, d[3], 0); q.setFromEuler(e); m.compose(new THREE.Vector3(d[0], d[2], -d[1]), q, s); im.setMatrixAt(j, m); }); im.castShadow = true; im.frustumCulled = false; G.add(im); conDetalle(im, GQ[i], A); }); GENTE.nGatos = n; return G; }
  const azar = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  /* 22-dic: sobre las aceras y calles nuevas de Madrid, a la altura de la losa y no a la del terreno */ function piso(x, y, z) { try { const h = window.ALTO_PISO && ALTO_PISO(x, y); if (h != null) return h; return window.C5 && C5.peldEn ? C5.peldEn(x, y, z) : z;   /* 24-dic P103: sobre los peldaños del empedrado del pueblo, a la cota del peldaño */ } catch (e) { return z; } }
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
    const andan = car.filter(c => c[8]), quietos = car.filter(c => !c[8]); const ga = andan.length ? poner(andan, 'carretera') : null, gq = quietos.length ? poner(quietos, 'publico') : null; if (ga) G.add(ga); if (gq) G.add(gq); const gn = animo.length ? poner(animo, 'publico') : null; if (gn) G.add(gn); try { const pr = perros([...per, ...car]); if (pr) G.add(pr); const ga_ = gatos(per); if (ga_) G.add(ga_); } catch (e) { MUN.errPerros = String(e).slice(0, 200); }
    if (MUN.g) { MUN.g.parent && MUN.g.parent.remove(MUN.g); } MUN.g = G; v3.escena.add(G); MUN.x = X; MUN.y = Y; GENTE.mundo = { dbP: MUN.dbP, pueblo: per.length, carretera: car.length, puerto: animo.length, dbg: MUN.dbg }; }
  setInterval(() => { try { if (!window.v3 || !window.Rodar || !Rodar.pos || !window.SIM_ESTADO || !SIM_ESTADO().rodando) return; if (window.GENTE_MUNDO === false) return;
      if (!GENTE.listas) { if (!MUN.pidiendo) { MUN.pidiendo = true; cargar(); } return; }
      const X = Rodar.pos.x, Y = Rodar.pos.y; let nm = 0; if (window.C5 && C5._PDAT) for (const P of C5._PDAT.values()) if (P._montado && X > P.x0 - 450 && X < P.x0 + P.nx + 450 && Y > P.y0 - 450 && Y < P.y0 + P.ny + 450) nm++; if (MUN.x == null || nm !== MUN.nm || Math.hypot(X - MUN.x, Y - MUN.y) > 60) { if (rehacer(X, Y)) MUN.nm = nm; }   /* 22-dic (Carlos: «no veo gente y decoración como perros»): si la primera pasada caía antes de llegar el barrio, las aceras se quedaban vacías hasta avanzar 60 m */ } catch (e) { GENTE.errorMundo = String(e).slice(0, 200); } }, 1500);
  window.GENTE = { cargar, poner, listas: null };
  /* 14-dic (Carlos: «en el segundo 21 de la ruta aparecen muchos muñecos en las aceras… de la nada»): los modelos de la gente solo se empezaban a cargar al arrancar a rodar
     y tardaban ~20 s; ahora se cargan en cuanto el simulador tiene su cargador, mientras se elige ruta */
  const pre = setInterval(() => { try { if (GENTE.listas || MUN.pidiendo) { clearInterval(pre); return; } if (window.GENTE_MUNDO === false || typeof GLTFLoaderSim === 'undefined' || !window.THREE) return; MUN.pidiendo = true; cargar(); clearInterval(pre); } catch (e) {} }, 1000);
})();
