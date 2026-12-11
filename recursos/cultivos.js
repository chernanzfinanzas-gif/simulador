/* 7-dic noche (Carlos: «las tierras de cultivo por estación… en otoño e invierno surcos en tierra, primavera brotes verdes y verano espigas amarillas»;
   «hazlo», tras ver los campos de Gemini). El suelo ya cambia con la estación (mundo-motor.js). Aquí, encima del suelo de cereal:
   - VERANO: espigas doradas de verdad (dos planos cruzados con textura) a menos de 120 m de la cámara.
   - OTOÑO: pacas de paja sueltas sobre los surcos, a menos de 300 m.
   Se prepara por cuadros de 32 m, de uno en uno y en segundo plano (sin tirones); cada cuadro es su propia malla y solo se enciende o apaga. */
window.CULTIVOS = (function () {
  const TS = 32, R_ESP = 250, R_PACA = 350, R_BRO = 200, R_LEJ = 1000, R_LEJB = 600, ESPL = new Map(), BROL = new Map(),   /* 9-dic tarde (Carlos: «¿se puede plantar a km de distancia para que no se vea crecer?»): hasta 250 m denso; de ahí a 1 km (600 en primavera) espaciado y algo mayor */   /* 9-dic tarde (Carlos: «el trigo debería plantarse más lejos, se ve aparecer»): antes 120 / 300 / 100 */ CEREAL = 3, ESP = new Map(), PAC = new Map(), BRO = new Map(), COLA = [];   /* 9-dic: BRO, brotes verdes de primavera */
  let est = null, G = null, matE = null, geoE = null, matP = null, geoP = null, matB = null, geoB = null;
  const hsh = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

  function texEspigas() { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
    for (let k = 0; k < 70; k++) { const bx = 6 + hsh(k, 1, 2) * 244, alto = 150 + hsh(k, 3, 4) * 95, ladeo = (hsh(k, 5, 6) - 0.5) * 30, tono = 150 + hsh(k, 7, 8) * 60;
      x.strokeStyle = `rgb(${tono + 40},${tono + 10},${Math.round(tono * 0.35)})`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(bx, 256); x.quadraticCurveTo(bx + ladeo * 0.3, 256 - alto * 0.6, bx + ladeo, 256 - alto); x.stroke();
      x.fillStyle = `rgb(${tono + 60},${tono + 25},${Math.round(tono * 0.3)})`; x.save(); x.translate(bx + ladeo, 256 - alto); x.rotate(ladeo / 120); x.beginPath(); x.ellipse(0, -11, 3.2, 13, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(240,215,140,0.8)'; x.lineWidth = 0.7; for (let a = 0; a < 5; a++) { x.beginPath(); x.moveTo(0, -20 + a * 4); x.lineTo(-5, -30 + a * 4); x.moveTo(0, -20 + a * 4); x.lineTo(5, -30 + a * 4); x.stroke(); } x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  /* 9-dic (Carlos: «primavera brotes verdes»): matas de hojas de trigo joven, verdes, sin espiga */
  function texBrotes() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    for (let k = 0; k < 120; k++) { const bx = 4 + hsh(k, 11, 2) * 248, alto = 55 + hsh(k, 13, 4) * 70, ladeo = (hsh(k, 15, 6) - 0.5) * 50, g = 120 + hsh(k, 17, 8) * 70;
      x.strokeStyle = `rgb(${Math.round(g * 0.45)},${Math.round(g)},${Math.round(g * 0.3)})`; x.lineWidth = 2.2 - hsh(k, 19, 1); x.beginPath(); x.moveTo(bx, 128); x.quadraticCurveTo(bx + ladeo * 0.2, 128 - alto * 0.7, bx + ladeo, 128 - alto); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function texPaca() { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c9a85a'; x.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 900; k++) { x.strokeStyle = `rgba(${150 + hsh(k, 1, 1) * 90},${120 + hsh(k, 2, 2) * 80},${50 + hsh(k, 3, 3) * 40},0.7)`; x.lineWidth = 1; const px = hsh(k, 4, 4) * 128, py = hsh(k, 5, 5) * 128; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 9, py + (hsh(k, 6, 6) - 0.5) * 3); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  function preparar() { if (G) return true; if (!window.THREE || !window.v3 || !v3.escena) return false;
    G = new THREE.Group(); G.name = 'cultivos'; G.userData.c5v = 'queda'; v3.escena.add(G);
    const a = new THREE.PlaneGeometry(1.5, 0.95).translate(0, 0.47, 0), b = a.clone().rotateY(Math.PI / 2); geoE = mezclar([a, b]);
    matE = new THREE.MeshLambertMaterial({ map: texEspigas(), alphaTest: 0.45, side: THREE.DoubleSide });
    geoP = new THREE.CylinderGeometry(0.62, 0.62, 1.2, 16).rotateZ(Math.PI / 2).translate(0, 0.6, 0); matP = new THREE.MeshLambertMaterial({ map: texPaca(), color: 0xffffff });
    { const a = new THREE.PlaneGeometry(1.3, 0.5).translate(0, 0.24, 0), b = a.clone().rotateY(Math.PI / 2); geoB = mezclar([a, b]); matB = new THREE.MeshLambertMaterial({ map: texBrotes(), alphaTest: 0.4, side: THREE.DoubleSide }); }
    return true; }
  function mezclar(L) { const pos = [], uv = [], nor = [], idx = []; let o = 0; for (const g of L) { const P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); uv.push(U.getX(i), U.getY(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); o += P.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }

  const libre = (x, y) => { const c = C5.carreteraCerca && C5.carreteraCerca(x, y); if (c && c.d < c.w + 2.5) return false; try { if (C5.cercaVia && C5.cercaVia(x, y, 6)) return false; } catch (e) {}   /* 9-dic: ni sobre la vía del tren */ if (C5.enPuebloXY && C5.enPuebloXY(x, y)) return false; return true; };
  function cuadroEspigas(ti, tj, brote, lejos) { const PS = lejos ? 3.5 : 1.25; const x0 = ti * TS, y0 = tj * TS, M = [], Cc = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    let algo = false; for (const [a, b] of [[4, 4], [28, 4], [4, 28], [28, 28], [16, 16]]) if (C5.claseEn(x0 + a, y0 + b) === CEREAL) algo = true; if (!algo) return null;
    const c0 = C5.carreteraCerca && C5.carreteraCerca(x0 + 16, y0 + 16), mirarVia = !c0 || c0.d < 40 || !!(C5.cercaVia && C5.cercaVia(x0 + 16, y0 + 16, 34)), enPu = C5.enPuebloXY && C5.enPuebloXY(x0 + 16, y0 + 16);
    for (let j = 0; j < TS; j += PS) for (let i = 0; i < TS; i += PS) { const x = x0 + i + hsh(i + x0, j + y0, 1) * PS * 0.88, y = y0 + j + hsh(i + x0, j + y0, 2) * PS * 0.88; if (C5.claseEn(x, y) !== CEREAL) continue;
      if (mirarVia || enPu) { if (!libre(x, y)) continue; } else if (C5.cercaVia && C5.cercaVia(x, y, 6)) continue; const z = C5.sueloVis ? C5.sueloVis(x, y) : null; if (z == null) continue;
      const r = hsh(x, y, 3), e = (0.85 + r * 0.35) * (lejos ? 1.6 : 1); Q.setFromAxisAngle(E, r * 6.283); S.set(e, e * (0.9 + hsh(x, y, 4) * 0.25), e); V.set(x, z - 0.03, -y); M4.compose(V, Q, S); M.push(...M4.elements); const t = 0.85 + hsh(x, y, 5) * 0.25; Cc.push(t, t * (0.96 + hsh(x, y, 6) * 0.06), t * 0.9); }
    if (!M.length) return null; const m = new THREE.InstancedMesh(brote ? geoB : geoE, brote ? matB : matE, M.length / 16); m.instanceMatrix.array.set(M); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Cc), 3); m.computeBoundingSphere(); m.receiveShadow = true; m.name = brote ? 'brotes' : 'espigas'; G.add(m); return m; }
  function cuadroPacas(ti, tj) { const x0 = ti * TS, y0 = tj * TS; if (C5.claseEn(x0 + 16, y0 + 16) !== CEREAL) return null; const n = Math.floor(hsh(ti, tj, 7) * 3.2) - 1; if (n < 1) return null;   /* 0, 1 o 2 pacas por cuadro con cereal */
    const M = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), E = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < n; k++) { const x = x0 + 4 + hsh(ti, tj, 10 + k) * 24, y = y0 + 4 + hsh(ti, tj, 20 + k) * 24; if (C5.claseEn(x, y) !== CEREAL || !libre(x, y)) continue; const z = C5.sueloVis ? C5.sueloVis(x, y) : null; if (z == null) continue;
      Q.setFromAxisAngle(E, hsh(ti, tj, 30 + k) * 6.283); V.set(x, z - 0.05, -y); M4.compose(V, Q, S); M.push(...M4.elements); }
    if (!M.length) return null; const m = new THREE.InstancedMesh(geoP, matP, M.length / 16); m.instanceMatrix.array.set(M); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.name = 'pacas'; G.add(m); return m; }

  function quitarTodo() { for (const Mp of [ESP, PAC, BRO, ESPL, BROL]) { for (const m of Mp.values()) if (m) { G.remove(m); m.dispose(); } Mp.clear(); } COLA.length = 0; }
  function paso() { try {
      if (!window.C5 || !C5.claseEn || !C5.estacion || !preparar()) return; if (window.CULTIVOS_OFF) { G.visible = false; return; } G.visible = true;
      const e = C5.estacion(); if (e !== est) { quitarTodo(); est = e; }
      const k = v3.cam; if (!k) return; const X = k.position.x, Y = -k.position.z;
      /* capas que tocan en esta estación: [mapa, radio, quién la hace, radio de la capa de cerca (para no pintar las dos a la vez)] */
      const CAPAS = est === 0 ? [[BRO, R_BRO, (a, b) => cuadroEspigas(a, b, true), 0], [BROL, R_LEJB, (a, b) => cuadroEspigas(a, b, true, true), R_BRO]]
        : est === 1 ? [[ESP, R_ESP, (a, b) => cuadroEspigas(a, b), 0], [ESPL, R_LEJ, (a, b) => cuadroEspigas(a, b, false, true), R_ESP]] : est === 2 ? [[PAC, R_PACA, cuadroPacas, 0]] : [];
      for (const Mp of [ESP, PAC, BRO, ESPL, BROL]) { const capa = CAPAS.find(c => c[0] === Mp);
        for (const [kk, m] of Mp) { const [a, b] = kk.split('_').map(Number), d = Math.hypot(a * TS + 16 - X, b * TS + 16 - Y);
          if (!capa || d > capa[1] + 80 || (capa[3] && d < capa[3] - 120)) { if (m) { G.remove(m); m.dispose(); } Mp.delete(kk); } else if (m) m.visible = d < capa[1] + 16 && (!capa[3] || d > capa[3] - 16); } }
      if (!CAPAS.length) return;
      if (!COLA.length) { const L = []; for (const [Mp, R, , Rin] of CAPAS) { const n = Math.ceil(R / TS), cx = Math.floor(X / TS), cy = Math.floor(Y / TS);
          for (let b = cy - n; b <= cy + n; b++) for (let a = cx - n; a <= cx + n; a++) { const kk = a + '_' + b; if (Mp.has(kk)) continue; const d = Math.hypot(a * TS + 16 - X, b * TS + 16 - Y); if (d <= R && (!Rin || d > Rin - 40)) L.push([d + (Rin ? 60 : 0), a, b, Mp]); } }
        L.sort((p, q) => p[0] - q[0]); for (const q of L) COLA.push(q); }
      const t0 = performance.now(); while (COLA.length && performance.now() - t0 < 7) { const [, a, b, Mp] = COLA.shift(), kk = a + '_' + b; if (Mp.has(kk)) continue; const capa = CAPAS.find(c => c[0] === Mp); if (!capa) continue; Mp.set(kk, capa[2](a, b)); }
    } catch (e) { CULTIVOS.error = String(e).slice(0, 200); } }
  setInterval(paso, 50);
  return { _ce: (a, b) => cuadroEspigas(a, b), error: null, estado: () => ({ estacion: est, espigas: ESP.size, lejos: ESPL.size + BROL.size, pacas: PAC.size, brotes: BRO.size, cola: COLA.length }) };
})();
