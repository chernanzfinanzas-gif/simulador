/* Generador de vehículos del simulador (2-dic-2026, Carlos: «los vehículos, coches, tractor, tren… a ver si hacemos un generador bueno también, de la calidad de esto»).
   Cada vehículo sale de una semilla. Diseños genéricos, sin marcas ni logotipos. Carrocería: perfil lateral extruido con bisel (cantos redondeados),
   habitáculo aparte con lunas superpuestas (quedan los pilares), ruedas con neumático y llanta, faros, pilotos, espejos y matrícula en blanco.
   Medidas en metros: x a lo largo (morro en +x), y arriba, z a lo ancho. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  function rng(s) { let a = (Math.imul(s | 0, 2654435761) >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const entre = (R, a, b) => a + (b - a) * R(), elige = (R, L) => L[Math.floor(R() * L.length) % L.length];
  const pesa = (R, L) => { const t = L.reduce((s, x) => s + x[1], 0); let u = R() * t; for (const x of L) { if ((u -= x[1]) <= 0) return x[0]; } return L[0][0]; };

  /* ---------- materiales (compartidos) ---------- */
  const M = {}, mat = (k, f) => M[k] || (M[k] = f());
  const pintura = hex => mat('p' + hex, () => new THREE.MeshPhongMaterial({ color: hex, shininess: 70, specular: 0x555555 }));
  const plano = hex => mat('l' + hex, () => new THREE.MeshLambertMaterial({ color: hex }));
  const cristal = () => mat('cristal', () => new THREE.MeshPhongMaterial({ color: 0x1c2630, shininess: 120, specular: 0x8899aa, side: THREE.DoubleSide }));
  const brillo = hex => mat('b' + hex, () => new THREE.MeshPhongMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.25, shininess: 100 }));
  const cromo = () => mat('cromo', () => new THREE.MeshPhongMaterial({ color: 0xb8bcc2, shininess: 110, specular: 0xffffff }));
  const goma = () => mat('goma', () => new THREE.MeshLambertMaterial({ color: 0x1b1b1d }));
  const plastico = () => mat('plast', () => new THREE.MeshLambertMaterial({ color: 0x26282b }));

  /* 2-dic (Carlos: «deben tener faros y que en el atardecer/noche iluminen»): faros y pilotos compartidos; de noche se encienden todos a la vez */
  const faro = () => mat('faro', () => new THREE.MeshPhongMaterial({ color: 0xeeeeea, emissive: 0xfff2d2, emissiveIntensity: 0.12, shininess: 120 }));
  const piloto = () => mat('piloto', () => new THREE.MeshPhongMaterial({ color: 0x9e1218, emissive: 0xff1a12, emissiveIntensity: 0.12, shininess: 90 }));
  let NOCHE = false, texHaz = null;
  function hazTex() { if (texHaz) return texHaz; const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), g = x.createRadialGradient(N * 0.04, N / 2, 2, N * 0.3, N / 2, N * 0.72);   /* luz que nace en los faros (izquierda = atrás) y se apaga hacia delante */ g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(0.5, 'rgba(255,230,180,0.45)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); return texHaz = new THREE.CanvasTexture(cv); }
  const matHaz = () => mat('haz', () => new THREE.MeshBasicMaterial({ color: 0xfff0cc, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const matManchon = () => mat('manchon', () => new THREE.MeshBasicMaterial({ map: hazTex(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  function haces(G, x, y, zs, ancho) { const H = new THREE.Group(); H.userData.haz = true; H.visible = NOCHE;
    if (false) for (const z of zs) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 7, 16, 1, true), matHaz());   /* sin conos en el aire: parecían tubos; sólo la luz en el asfalto, como el foco de la bici */ c.rotation.z = Math.PI / 2 + 0.07; c.position.set(x + 3.5, y - 0.2, z); H.add(c); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, ancho * 2.1), matManchon()); m.rotation.x = -Math.PI / 2; m.position.set(x + 4.4, 0.03, 0);   /* 2-dic (Carlos: «esa luz es lateral, debe ser como el foco de mi bici»): estaba girada 90°; ahora, alargada hacia delante */ H.add(m); G.add(H); }
  function ponerNoche(on, raiz) { NOCHE = !!on; faro().emissiveIntensity = on ? 2.2 : 0.12; piloto().emissiveIntensity = on ? 1.6 : 0.12; for (const k in M) { if (k.startsWith('luzfaroC')) M[k].emissiveIntensity = on ? 1.6 : 0; else if (k.startsWith('luzfaro')) M[k].emissiveIntensity = on ? 2.2 : 0.12; else if (k.startsWith('luzpiloto')) M[k].emissiveIntensity = on ? 1.6 : 0.12; } if (raiz) raiz.traverse(o => { if (o.userData && o.userData.haz) o.visible = NOCHE; }); }
  const caja = (G, w, h, d, m, x, y, z, ry) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (ry) b.rotation.y = ry; G.add(b); return b; };
  function extruir(pts, prof, m, bisel, z0) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
    const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, (z0 == null ? -prof / 2 : z0)); return new THREE.Mesh(g, m); }
  function cuadro(a, b, c, d, m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return new THREE.Mesh(g, m); }
  function rueda(G, x, z, r, ancho, llanta, lado, cubos) { const W = new THREE.Group();
    const n = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ancho, 22), goma()); n.rotation.x = Math.PI / 2; W.add(n);
    /* 8-dic: llanta grande (72 % del radio) con radios hasta el borde, como las de ahora; el negro de dentro deja ver los radios */
    const ll = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, ancho + 0.012, 24), llanta); ll.rotation.x = Math.PI / 2; W.add(ll);
    const fondo = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, ancho + 0.016, 24), plastico()); fondo.rotation.x = Math.PI / 2; W.add(fondo);
    const cu = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.14, r * 0.14, ancho + 0.03, 12), llanta); cu.rotation.x = Math.PI / 2; W.add(cu);
    const nR = cubos || 5; for (let k = 0; k < nR; k++) { const a = k / nR * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(r * (nR > 6 ? 0.06 : 0.1), r * 0.52, 0.025), llanta); b.position.set(Math.cos(a) * r * 0.39, Math.sin(a) * r * 0.39, lado * (ancho / 2 + 0.01)); b.rotation.z = a - Math.PI / 2; W.add(b); }
    W.position.set(x, r, z); G.add(W); return W; }

  /* ---------- turismos ---------- */
  const TIPOS = {
    utilitario: { n: 'Utilitario', L: [3.7, 4.05], W: [1.65, 1.75], H: [1.42, 1.52], rw: 0.29, cola: 'hatch', puertas: [3, 5] },
    compacto:   { n: 'Compacto', L: [4.2, 4.4], W: [1.76, 1.82], H: [1.42, 1.5], rw: 0.31, cola: 'hatch', puertas: [5] },
    berlina:    { n: 'Berlina', L: [4.6, 4.9], W: [1.8, 1.86], H: [1.42, 1.48], rw: 0.32, cola: 'maletero', puertas: [4] },
    ranchera:   { n: 'Ranchera', L: [4.6, 4.85], W: [1.8, 1.85], H: [1.47, 1.53], rw: 0.32, cola: 'familiar', puertas: [5] },
    suv:        { n: 'SUV', L: [4.3, 4.65], W: [1.82, 1.9], H: [1.6, 1.72], rw: 0.36, cola: 'hatch', puertas: [5], alto: true, moldura: true },
    monovol:    { n: 'Furgoneta mixta', L: [4.3, 4.6], W: [1.8, 1.86], H: [1.8, 1.9], rw: 0.31, cola: 'caja', puertas: [5] },
    todoterreno:{ n: 'Todoterreno', L: [4.2, 4.8], W: [1.82, 1.9], H: [1.82, 1.95], rw: 0.38, cola: 'caja', puertas: [3, 5], alto: true, moldura: true, rueda: true, cuadrado: true },
    furgon:     { n: 'Furgoneta de reparto', L: [4.9, 5.5], W: [1.95, 2.05], H: [2.2, 2.45], rw: 0.33, cola: 'caja', puertas: [3], furgon: true },   /* 2-dic (Carlos: «como mucho una furgoneta»; camiones no) */
    pickup:     { n: 'Pick-up', L: [5.1, 5.4], W: [1.82, 1.88], H: [1.75, 1.82], rw: 0.37, cola: 'caja', puertas: [4], alto: true, pickup: true },
  };
  /* 8-dic (Carlos: «me gustaría ver si eres capaz de modelizar mi coche»): su coche, un compacto de 5 puertas híbrido, blanco perla con techo negro, llantas de 18". Medidas de ficha: 4,37 × 1,79 × 1,435 m, batalla 2,64 m. Sin logotipos ni letras. */
  const ESPECIALES = { carlos: { n: 'El coche de Carlos', L: [4.37, 4.37], W: [1.79, 1.79], H: [1.435, 1.435], rw: 0.32, cola: 'hatch', puertas: [5], carlos: true, color: 0xeeeee8 } };
  /* 8-dic (Carlos: «mi coche es uno más, pero mete más colores»): el mismo modelo en el tráfico, en sus colores (sacados a ojo de sus fotos), siempre con techo negro */
  /* 8-dic (Carlos: «Toyota Land Cruiser», con 4 capturas de toyota.es): todoterreno 250. Ficha: 4,925 × 1,98 × 1,86 m, batalla 2,85, altura libre 0,215. Sin letras ni logotipos */
  ESPECIALES.landcruiser = { n: 'Todoterreno grande (Land Cruiser)', L: [4.925, 4.925], W: [1.98, 1.98], H: [1.735, 1.735], rw: 0.41, cola: 'caja', puertas: [5], alto: true, cuadrado: true, LC: true, color: null, colores: [[0x6c8497, 3], [0xe9e9e6, 3], [0x8f7a55, 2], [0x1b1c1f, 2], [0x9a9c9e, 2]] };
  ESPECIALES.corolla = Object.assign({}, ESPECIALES.carlos, { n: 'Compacto como el de Carlos', color: null, colores: [[0xeeeee8, 3], [0xc0501f, 2], [0xa8122c, 2], [0x17806c, 2], [0x2c9ed8, 1.5]] });
  const COLORES = [[0xf2f2f0, 30], [0x8f9499, 14], [0x55595e, 7], [0x16181b, 12], [0xc3c6c9, 12], [0x1f3f73, 6], [0x2f5d9a, 3], [0xa31f1f, 6], [0x6b1820, 2], [0x2f4a35, 2], [0xc9b893, 2], [0xd26a1d, 1.5], [0xe0c23a, 1], [0x3f8fb0, 1.5]];

  /* 8-dic (Carlos: «podemos rehacerlos, no me gustan mucho»): turismo nuevo, superficie continua como el morro del tren.
     Se dibujan ~90 cortes a lo largo del coche; cada corte es la mitad de la sección (bajos, hueco de rueda, costado abombado, hombro, techo estrecho)
     reflejada y suavizada. Cristales, bajos y calandra se pintan sobre la misma superficie (campos aG/aP: dentro si > 0), con borde limpio. */
  const matLoft = hex => mat('lf' + hex, () => { const m = new THREE.MeshPhongMaterial({ color: hex, shininess: 80, specular: 0x666666 });
    m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aG; attribute float aP; attribute float aR; attribute float aJ; varying float vG; varying float vP; varying float vR; varying float vJ; varying float vNy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aG; vP = aP; vR = aR; vJ = aJ; vNy = normal.y;');
      sh.fragmentShader = 'varying float vG; varying float vP; varying float vR; varying float vJ; varying float vNy;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vG > 0.0) diffuseColor.rgb = mix(vec3(0.04, 0.055, 0.07), vec3(0.3, 0.36, 0.43), clamp(vNy, 0.0, 1.0) * 0.75); else if (vJ > 0.0) diffuseColor.rgb *= 0.35; else if (vR > 0.0) diffuseColor.rgb = vec3(0.018, 0.019, 0.022); else if (vP > 0.0) diffuseColor.rgb = vec3(0.075, 0.078, 0.085);'); };
    m.customProgramCacheKey = () => 'cocheLoft'; return m; });
  const luzLoft = (k, campo) => mat('luz' + k + campo, () => { const m = k === 'faroC' ? new THREE.MeshPhongMaterial({ color: 0x2c3138, emissive: 0xfff2d2, emissiveIntensity: 0.0, shininess: 130, specular: 0xaaaaaa, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) : k === 'faro' ? new THREE.MeshPhongMaterial({ color: 0xf4f4ee, emissive: 0xfff2d2, emissiveIntensity: 0.12, shininess: 120, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
      : new THREE.MeshPhongMaterial({ color: 0xa3141a, emissive: 0xff1a12, emissiveIntensity: 0.12, shininess: 90, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float ' + campo + '; varying float vL;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = ' + campo + ';');
      sh.fragmentShader = 'varying float vL;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vL < 0.0) discard;'); };
    m.customProgramCacheKey = () => 'luzLoft' + k + campo; return m; });
  function turismo(semilla, tipo) {
    const R = rng(semilla), T = TIPOS[tipo] || ESPECIALES[tipo], G = new THREE.Group(), C = !!T.carlos, LC = !!T.LC;
    const L = entre(R, T.L[0], T.L[1]), W = entre(R, T.W[0], T.W[1]), H = entre(R, T.H[0], T.H[1]), rw = C || LC ? T.rw : T.rw * entre(R, 0.97, 1.04), col = T.color || pesa(R, T.colores || COLORES);
    const caja_ = !!T.cuadrado || !!T.furgon, xf = L / 2, xr = -L / 2, gc = LC ? 0.215 : T.alto ? 0.2 : 0.13, yb0 = gc + 0.08;
    const batalla = LC ? 2.85 : C ? 2.64 : L * (T.furgon ? 0.62 : entre(R, 0.6, 0.63)), xfw = batalla / 2 + (LC ? 0.1175 : C ? 0 : L * 0.03), xrw = -batalla / 2 + (LC ? 0.1175 : C ? 0 : L * 0.03),   /* todoterreno: voladizos 0,92 delante y 1,15 detrás (medidos en su perfil) */   /* su coche: voladizos iguales (~0,87 m), medidos en su foto de perfil */ ra = rw + 0.05;
    const belt = LC ? 1.27 : C ? 0.96 : T.furgon ? 1.15 : H * (T.alto ? 0.6 : 0.6), beltAt = x => C ? belt + 0.11 * Math.pow(Math.max(0, (xf - 0.6 - x) / (L - 0.6)), 1.3) : LC ? belt + 0.07 * Math.max(0, Math.min(1, (xA - 0.6 - x) / 2.6)) : belt;   // línea de cintura (bajo las ventanas); en su coche sube hacia atrás
    // --- silueta superior (x → y), de delante a atrás, en fracciones del largo desde el morro
    const fA = LC ? 1.4425 / L : T.furgon ? 0.15 : T.pickup ? 0.3 : caja_ ? 0.24 : tipo === 'monovol' ? 0.2 : T.alto ? 0.27 : 0.31;   // base del parabrisas
    const parab = LC ? 0.6 : C ? 1.15 : T.furgon ? 0.5 : caja_ ? 0.3 : tipo === 'monovol' ? 0.9 : T.alto ? entre(R, 0.75, 0.85) : entre(R, 0.95, 1.1);
    const yNose = LC ? 1.08 : C ? 0.74 : T.furgon ? belt - 0.08 : caja_ ? belt - 0.06 : belt - (T.alto ? 0.09 : 0.12),   /* 8-dic (Carlos: «morro muy bajo y afilado… caída del capó menos pronunciada y más frente») */ xA = xf - fA * L, xRF = xA - parab;
    let sil;
    if (LC) sil = [[xf, 1.04], [xf - 0.06, 1.08], [xf - 0.4, 1.15], [xA, 1.29], [xRF, H], [xr + 0.2, H - 0.005], [xr + 0.07, H - 0.04], [xr + 0.01, H - 0.12], [xr, 1.1]];
    else if (C) sil = [[xf, 0.74], [xf - 0.05, 0.81], [xf - 0.18, 0.865], [xf - 0.5, 0.905], [xA, 0.97], [xRF, H], [xRF - 0.45, H - 0.006], [xr + 0.5, 1.385], [xr + 0.32, 1.375], [xr + 0.14, 1.02], [xr + 0.04, 0.93], [xr, 0.62]];
    else if (T.pickup) { const xCab = xA - L * 0.36; sil = [[xf, yNose - 0.12], [xf - 0.12, yNose], [xA, belt + 0.02], [xRF, H], [xCab + 0.08, H], [xCab, belt + 0.05], [xCab - 0.05, belt + 0.02], [xr + 0.05, belt + 0.02], [xr, belt - 0.1]]; }
    else if (T.cola === 'maletero') { const xRB = xr + L * 0.31, xC = xr + L * 0.17; sil = [[xf, yNose - 0.07], [xf - 0.1, yNose], [xA, belt + 0.03], [xRF, H], [xRB, H - 0.02], [xC, belt + 0.1], [xr + 0.18, belt + 0.07], [xr, belt - 0.08]]; }
    else if (T.cola === 'hatch') { const xRB = xr + L * (T.alto ? 0.12 : 0.17); sil = [[xf, yNose - 0.07], [xf - 0.1, yNose], [xA, belt + 0.03], [xRF, H], [xRB, H - 0.02], [xr + 0.04, belt + 0.12], [xr, belt - 0.1]]; }
    else { const xRB = xr + (caja_ ? 0.1 : 0.22); sil = [[xf, yNose - 0.1], [xf - (caja_ ? 0.06 : 0.12), yNose], [xA, belt + 0.03], [xRF, H], [xRB, H - 0.01], [xr + 0.02, H - (caja_ ? 0.06 : 0.12)], [xr, belt - 0.05]]; }
    const yTop0 = x => { for (let k = 1; k < sil.length; k++) { const a = sil[k - 1], b = sil[k]; if (x <= a[0] && x >= b[0]) return a[1] + (b[1] - a[1]) * (a[0] - x) / ((a[0] - b[0]) || 1); } return sil[x > 0 ? 0 : sil.length - 1][1]; };
    const sua = caja_ ? 0.05 : C ? 0.1 : 0.14, yTop = x => { let s = 0; for (let k = -3; k <= 3; k++) s += yTop0(Math.max(xr, Math.min(xf, x + k * sua / 3))); return s / 7; };   // silueta suavizada
    const yRoof = H, enCabina = x => x < xA + 0.02 && x > (T.pickup ? xA - L * 0.36 : xr + 0.05);
    // --- planta: medio ancho (rectángulo de esquinas muy redondas, más en el morro)
    const pF = LC ? 5.5 : caja_ ? 7 : C ? 6 : 4.2, pR = LC ? 4.5 : caja_ ? 7 : C ? 3.1 : 4.5, hw = x => { const u = C ? (x >= 0 ? Math.max(0, (x - 0.95) / (xf - 0.95)) : Math.max(0, (-x - 1.25) / (-xr - 1.25))) : x >= 0 ? x / xf : x / xr, p = C ? (x >= 0 ? 2.3 : 2.1) : x >= 0 ? pF : pR;   /* su coche: redondea sólo los voladizos (delante y detrás de las ruedas), para que la aleta trasera quede entera */ return W / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), p)), 1 / p); };
    const ybX = x => yb0 + (LC ? 0.24 : C ? (x > 0 ? 0.0 : 0.1) : 0.14) * Math.pow(Math.max(0, (Math.abs(x) - (L / 2 - 0.55)) / 0.55), 2);   // los bajos suben en los voladizos
    const arcoY = x => { let y = 0; for (const xw of [xfw, xrw]) { const d = Math.abs(x - xw); if (d < ra) y = Math.max(y, rw + Math.sqrt(ra * ra - d * d)); } return y; };
    const tumb = caja_ ? 0.92 : C ? 0.74 : T.alto ? 0.84 : 0.8;   // ancho del techo respecto a la cintura
    // --- corte: media sección (z ≥ 0), de abajo en el centro a arriba en el centro
    const corte = x => { const h = hw(x), yb = ybX(x), yt = yTop(x), yA = Math.max(yb, arcoY(x)), g = Math.max(0, Math.min(1, (yt - beltAt(x) - 0.02) / 0.18)), bel = Math.min(beltAt(x), yt - 0.04), hl = Math.max(C || LC ? 0.003 : 0.05, h);
      const hip = caja_ ? 0 : (C ? 0.13 * Math.exp(-Math.pow((x - xrw) / 0.8, 2)) : 0.035 * Math.exp(-Math.pow((x - xrw) / 0.7, 2))) + (C ? 0.05 : 0.02) * Math.exp(-Math.pow((x - xfw) / 0.55, 2)), hB = hl * (caja_ ? 1 : C ? 0.93 : 0.965) * (1 + hip);   /* aletas */
      const kC = Math.max(0, Math.min(1, (x - xr) / 0.35, (xf - x) / 0.35)), bulto = caja_ ? 1.0 : 1.025, pozo = Math.min(0.3, hl * 0.4), ys = Math.min(bel - 0.06, Math.max(yA, yb) + 0.12);
      const P = [[0, yb], [hB - pozo, yb], [hB - pozo, yA], [hB * 0.985, yA], [hB * (caja_ ? 1 : C ? 1 - 0.035 * kC : 0.995), Math.min(bel - 0.1, yA + 0.06)], [hB * (C ? 1 + 0.035 * kC : bulto), C ? ys + (bel - ys) * 0.7 : (ys + bel) / 2], [hl * (caja_ ? 1 : 0.975), bel]];   /* su coche: puerta hundida abajo y hombro marcado arriba */
      const sinC = [[hl * (caja_ ? 0.96 : 0.9), yt - 0.015], [hl * 0.62, yt], [hl * 0.3, yt], [0, yt]];
      const rT = hl * (C ? 0.74 + 0.18 * Math.max(0, Math.min(1, ((xr + 0.8) - x) / 0.6)) : tumb), conC = [[hl * (caja_ ? 0.985 : 0.95), bel + 0.04], [rT + (hl - rT) * 0.25, yt - (caja_ ? 0.05 : 0.09)], [rT * 0.75, yt - 0.006], [0, yt]];
      for (let k = 0; k < 4; k++) P.push([sinC[k][0] + (conC[k][0] - sinC[k][0]) * g, sinC[k][1] + (conC[k][1] - sinC[k][1]) * g]);
      if (LC) { P.splice(8, 0, [P[8][0], P[8][1]]); P.splice(6, 0, [P[6][0], P[6][1]]); P.splice(3, 0, [P[3][0], P[3][1]]); }   /* todoterreno: aristas vivas en el hombro, el techo y abajo */
      if (C && hip > 0.001) for (let k = 4; k < 7; k++) { const wy = Math.max(0.6, Math.min(1, 1 - (P[k][1] - 0.6) / 0.5)); P[k][0] *= (1 + hip * wy) / (1 + hip); }   /* la aleta saca su ancho abajo y se recoge hacia los pilotos: visto desde atrás, lo más ancho es abajo */
      if (C) { const r = Math.max(0, Math.min(1, ((xrw - 0.2) - x) / 0.55));   /* 8-dic (Carlos: «por atrás el parachoques es más ancho por abajo que por arriba»): detrás de la rueda, abajo a todo lo ancho y arriba recogido */
        const wB = Math.max(0, Math.min(1, ((xrw - 0.05) - x) / 0.35));   /* detrás de la rueda: la parte baja no se redondea en planta como la de arriba */
        if (wB > 0) { const u = Math.max(0, (-x - 1.25) / (-xr - 1.25)), hL = W / 2 * 1.0 * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), 4.2)), 1 / 4.2), q = Math.max(1, hL / Math.max(hl, 1e-3));
          for (let k = 1; k < P.length; k++) { const al = Math.max(0, Math.min(1, (P[k][1] - yb - 0.3) / 0.35)); P[k][0] *= (1 + (q - 1) * wB * (1 - al)) * (1 - 0.015 * wB * al); }
          P[4][0] = P[3][0]; P[4][1] = yb + 0.3 * wB + P[4][1] * 0 + (1 - wB) * (P[4][1] - yb); }   /* lateral del paragolpes recto y vertical hasta abajo (30 cm), esquina en ángulo */
        P.splice(3, 0, [P[3][0], P[3][1]]); }   /* esquina de abajo viva (punto doble: el suavizado no la mete hacia dentro) */
      let Q = P; for (let it = 0; it < 3; it++) { const N = [Q[0]]; for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1]; N.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } N.push(Q[Q.length - 1]); Q = N; }
      return { Q, h: hl, yt, bel, rT }; };
    // --- campos de pintura: cristal (aG) y plástico negro (aP); en metros, dentro si > 0
    const nP = elige(R, T.puertas), xB = T.furgon ? xA - 1.0 : xA - (xA - (T.pickup ? xA - L * 0.36 : xr)) * (nP === 3 ? 0.55 : 0.47);
    const xVent0 = C ? xrw + 0.02 : xr + (T.cola === 'maletero' ? L * 0.31 : T.cola === 'hatch' ? L * (T.alto ? 0.14 : 0.2) : caja_ ? 0.25 : 0.35);
    const campoG = (x, y, z, S) => { const az = Math.abs(z);
      const lado = Math.min(y - (S.bel + 0.06), (S.yt - 0.075) - y, az - S.rT * 1.0, (xA - 0.16 - (xA - xRF) * Math.max(0, Math.min(1, (y - S.bel) / (H - S.bel))) - 0.07) - x, x - (T.furgon ? xA - 1.0 : T.pickup ? xA - L * 0.36 + 0.12 : xVent0), Math.abs(x - xB) - 0.06);
      const frente = Math.min((xA - 0.04) - x, x - (xRF + 0.09), S.rT * 0.9 - az, y - (S.bel + 0.05));
      let tras = -1; if (LC) tras = Math.min(y - 1.36, 1.67 - y, S.rT * 0.86 - az, (xr + 0.08) - x); else if (C) tras = Math.min((xr + 0.4) - x, x - (xr + 0.13), y - 1.05, 1.335 - y, S.rT * 0.93 - az); else if (!T.pickup && !T.furgon) { const xRB2 = T.cola === 'maletero' ? xr + L * 0.31 : T.cola === 'hatch' ? xr + L * (T.alto ? 0.12 : 0.17) : xr + 0.22, xT = T.cola === 'maletero' ? xr + L * 0.17 : xr; tras = Math.min((xRB2 - 0.08) - x, x - (xT + 0.1), S.rT * 0.92 - az, y - (S.bel + 0.1)); }
      return Math.max(lado, frente, tras); };
    const campoP = (x, y, z, S) => { const yb = ybX(x); let p = (yb + 0.09) - y;   // franja baja (talonera y bajos de paragolpes)
      if (!C) p = Math.max(p, Math.min(x - (xf - 0.2), (yb + 0.2) - y));   // paragolpes delantero
      p = Math.max(p, Math.min(x - (xf - 0.12), W * 0.24 - Math.abs(z), y - (yb + 0.26), (yNose - 0.12) - y));   // calandra
      if (!C) p = Math.max(p, Math.min((xr + 0.15) - x, (yb + 0.2) - y));   // paragolpes trasero
      p = Math.max(p, Math.min(arcoY(x) + 0.015 - y, S.h * 0.975 - Math.abs(z)));   // pared del hueco de rueda
      if (LC) { const az = Math.abs(z), yb2 = ybX(x); let pa = -1;
        for (const xw of [xfw, xrw]) { const d = Math.abs(x - xw); pa = Math.max(pa, Math.min((ra + 0.13) - d, (rw + ra * 0.9 + 0.12) - y, az - S.h * 0.86)); }   // pasos de rueda (aletines negros)
        p = Math.max(p, pa, (yb2 + 0.2) - y, Math.min(x - (xf - 0.3), 0.8 - y), Math.min((xr + 0.3) - x, 0.78 - y));   // estribos, paragolpes delantero y trasero
        p = Math.max(p, Math.min(x - (xf - 0.3), W * 0.26 - az, y - 0.86, 1.02 - y));   // calandra horizontal
        for (const zs of [1, -1]) p = Math.max(p, Math.min(x - (xf - 0.4), 0.16 - Math.abs(z - zs * W * 0.345), 0.12 - Math.abs(y - 0.94)));   // marco oscuro de los faros
        p = Math.max(p, Math.min(x - (xf - 0.15), 0.8 - y, W * 0.27 - az, y - 0.4)); }
      if (C) { const az = Math.abs(z), yb2 = ybX(x), t = Math.max(0, Math.min(1, (y - 0.17) / 0.38));
        p = Math.max(p, Math.min(x - (xf - 0.3), (W * 0.34 - W * 0.04 * t) - az, y - 0.17, 0.55 - y));   // calandra grande en trapecio (0,17-0,55 m)
        const yV = 0.65 - 0.035 * Math.max(0, 1 - az / (W * 0.22)); p = Math.max(p, Math.min(x - (xf - 0.2), W * 0.22 - az, y - (yV - 0.035), (yV + 0.03) - y));   // la uve negra que une los faros
        p = Math.max(p, Math.min(x - (xf - 0.4), az - W * 0.37, W * 0.45 - az, y - (yb2 + 0.1), (yb2 + 0.3) - y));   // tomas laterales (antinieblas)
        p = Math.max(p, Math.min((xr + 0.22) - x, (yb2 + 0.3) - y, W * 0.44 - az));   // difusor trasero
        p = Math.max(p, (yb2 + 0.12) - y); }
      if (T.pickup) p = Math.max(p, Math.min((xA - L * 0.36 - 0.05) - x, x - (xr + 0.1), y - (belt - 0.03), S.h * 0.9 - Math.abs(z)));   // caja de la pick-up (cubierta)
      return p; };
    const fH = yNose - 0.07, campoF = (x, y, z) => { const az = Math.abs(z); if (LC) return Math.min(0.095 - Math.hypot(az - W * 0.35, y - 0.94), x - (xf - 0.4)); if (C) { const t = az / (W / 2), yc = 0.655 + 0.01 * t, hh = 0.025 + 0.08 * t * t; return Math.min(y - (yc - hh), (yc + hh) - y, az - W * 0.2, x - (xf - 0.7), (W / 2 + 0.01) - az); } const yc = fH + 0.03 * (az / (W / 2)); return Math.min(y - (yc - 0.05), (yc + 0.045) - y, az - W * 0.17, x - (xf - 0.5), (W / 2 + 0.01) - az); };
    const campoT = (x, y, z) => { const az = Math.abs(z); if (LC) return Math.min(az - W * 0.385, y - 0.95, 1.27 - y, (xr + 0.25) - x); if (C) { const t = az / (W / 2), yc = 0.86 + 0.02 * t, hh = 0.022 + 0.06 * t * t; return Math.max(Math.min(y - (yc - hh), (yc + hh) - y, az - 0.36, (xr + 0.55) - x), Math.min(az - W * 0.43, W * 0.475 - az, y - 0.44, 0.56 - y, (xr + 0.12) - x)); } const yc = belt - 0.1; return Math.min(y - (yc - 0.06), (yc + 0.05) - y, az - W * 0.2, (xr + 0.45) - x); };
    const juntas = T.furgon ? [xA - 1.1, xA - 2.4] : T.pickup ? [xA - 0.12, xB + 0.02, xA - L * 0.36 + 0.05] : nP === 3 ? [xA - 0.12, xB - 0.25] : [xA - 0.12, xB + 0.02, xB - 0.04, Math.max(xrw + ra + 0.04, xVent0 - 0.02)];
    const campoJ = (x, y, z, S) => { let j = -1; for (const xj of juntas) j = Math.max(j, Math.min(0.006 - Math.abs(x - xj), (S.bel + 0.02) - y, y - (arcoY(x) > 0 ? arcoY(x) + 0.02 : ybX(x) + 0.1), Math.abs(z) - S.h * 0.8)); return j; };
    // --- malla
    const NX0 = 130, xs = []; for (let i = 0; i <= NX0; i++) { const u = i / NX0; xs.push(xr + (xf - xr) * (0.5 - 0.5 * Math.cos(Math.PI * u))); }   // más cortes en morro y cola
    for (const xj of juntas) for (const d of [-0.0075, -0.0045, 0.0045, 0.0075]) xs.push(xj + d); xs.sort((a, b) => a - b); const NX = xs.length - 1;   /* cortes justo en las juntas: líneas limpias */
    const pos = [], aG = [], aP = [], aF = [], aT = [], aR = [], aD = [], aJ = [], idx = []; let NR = 0; const cortes = [];
    xs.forEach(x => { const S = corte(x), Q = S.Q, anillo = [...Q.slice().reverse().map(p => [-p[0], p[1]]), ...Q.slice(1, -1), [0, Q[Q.length - 1][1]]]; NR = anillo.length; cortes.push({ x, S, anillo });
      for (const [z, y] of anillo) { pos.push(x, y, z); aG.push(campoG(x, y, z, S)); aP.push(campoP(x, y, z, S)); aJ.push(campoJ(x, y, z, S)); aF.push(campoF(x, y, z)); aT.push(campoT(x, y, z)); aD.push(C ? (() => { const az = Math.abs(z), yc = 0.655 + 0.01 * (az / (W / 2)) + 0.025 + 0.08 * Math.pow(az / (W / 2), 2) - 0.012; return Math.min(y - (yc - 0.013), (yc + 0.013) - y, az - W * 0.215, x - (xf - 0.78), (W / 2 + 0.01) - az); })() : -1); aR.push(C ? (() => { const az = Math.abs(z), b = y - (S.bel + 0.035); return Math.max(Math.min(b, (xA - 0.12) - x, x - (xr + 0.45)), Math.min((xr + 0.45) - x, y - 1.335), Math.min((xr + 0.45) - x, az - S.rT * 0.95, b)); })() : -1); }   /* techo, montantes y alerón negros; capó y portón blancos */ });
    for (let i = 0; i < NX; i++) for (let a = 0; a < NR - 1; a++) { const i0 = i * NR + a, i2 = i0 + NR; idx.push(i0, i2, i0 + 1, i0 + 1, i2, i2 + 1); }
    for (let i = 0; i < NX; i++) { const i0 = i * NR + NR - 1, i2 = i0 + NR, n0 = i * NR, n2 = n0 + NR; idx.push(i0, n0, i2, n0, n2, i2, i0, i2, n0, n0, i2, n2); }   /* 9-dic (Carlos: «los coches siguen con la línea vertical transparente», vista trasera): el anillo de cada corte no se cerraba en el centro; en la cola sus dos puntas no coinciden y quedaba una rendija */
    for (const [i, sg] of [[0, -1], [NX, 1]]) { let cy = 0; for (let a = 0; a < NR; a++) cy += pos[(i * NR + a) * 3 + 1]; cy /= NR; const c = pos.length / 3; pos.push(xs[i] + sg * 0.004, cy, 0); aG.push(-1); aP.push(campoP(xs[i], cy, 0, cortes[i].S)); aF.push(-1); aT.push(-1); aD.push(-1); aR.push(-1); aJ.push(-1);
      for (let a = 0; a < NR; a++) { const k = i * NR + a, k1 = i * NR + (a + 1) % NR; idx.push(c, k, k1, c, k1, k); } }   /* 9-dic: la tapa de la cola miraba hacia dentro y desde atrás no se pintaba (la «franja vertical transparente»): ahora por las dos caras y cerrando la vuelta */   /* tapas: en las puntas el corte mide 10 cm y quedaba un agujero */
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aG', new THREE.Float32BufferAttribute(aG, 1)); geo.setAttribute('aP', new THREE.Float32BufferAttribute(aP, 1)); geo.setAttribute('aF', new THREE.Float32BufferAttribute(aF, 1)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1)); geo.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1)); geo.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1)); geo.setAttribute('aJ', new THREE.Float32BufferAttribute(aJ, 1)); geo.setIndex(idx); geo.computeVertexNormals();
    { const Nn = geo.attributes.normal; for (const [i, sg] of [[0, -1], [1, -1], [NX, 1], [NX - 1, 1]]) { const f = i === 0 || i === NX ? 1 : 0.5; for (let a = 0; a < NR; a++) { const k = i * NR + a, v = new THREE.Vector3(Nn.getX(k), Nn.getY(k), Nn.getZ(k)).lerp(new THREE.Vector3(sg, Nn.getY(k) * 0.5, 0), f).normalize(); Nn.setXYZ(k, v.x, v.y, v.z); } } }   // en las puntas el corte es casi una línea y la luz salía mal
    G.add(new THREE.Mesh(geo, matLoft(col)));
    for (const [campo, A, k] of [['aF', aF, C ? 'faroC' : 'faro'], ['aT', aT, 'piloto'], ...(C ? [['aD', aD, 'faro']] : [])]) { const sub = []; for (let t = 0; t < idx.length; t += 3) if (A[idx[t]] > -0.08 || A[idx[t + 1]] > -0.08 || A[idx[t + 2]] > -0.08) sub.push(idx[t], idx[t + 1], idx[t + 2]);   // sólo los triángulos de esa zona
      const gl = geo.clone(); gl.setIndex(sub); G.add(new THREE.Mesh(gl, luzLoft(k, campo))); }
    // fondo del hueco de rueda (oscuro, para que no se vea a través)
    for (const xw of [xfw, xrw]) for (const sg of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(ra, 18, 0, Math.PI), goma()); f.position.set(xw, rw, sg * (hw(xw) - Math.min(0.3, hw(xw) * 0.4) + 0.01)); if (sg < 0) f.rotation.y = Math.PI; G.add(f); }
    // --- piezas sobre la superficie: faros, pilotos, retrovisores, manillas, matrículas
    const enSup = (x, y, z) => { const S = corte(x); let best = S.h, bd = 1e9; for (const p of S.Q) { const d = Math.abs(p[1] - y); if (d < bd) { bd = d; best = p[0]; } } return best; };
    for (const sg of [-1, 1]) {
      const xm = xA - 0.14, zm = sg * (hw(xm) + 0.06), rv = caja(G, LC ? 0.09 : 0.07, LC ? 0.2 : 0.085, LC ? 0.2 : 0.17, C || LC ? pintura(0x141518) : pintura(col), xm, belt + (LC ? 0.12 : 0.08), zm); rv.rotation.y = sg * 0.15; caja(G, 0.012, 0.07, 0.15, cristal(), xm - 0.04, belt + 0.08, zm);   // retrovisor
      for (const xh of nP === 3 || T.furgon ? [xB + 0.35] : [xB + 0.35, xB - 0.7]) caja(G, 0.14, 0.025, 0.02, plastico(), xh, belt - 0.12, sg * (hw(xh) * 1.02 + 0.005)); }
    const xPF = (() => { let x = xf; while (x > xf - 0.6 && hw(x) < 0.24) x -= 0.005; return x; })(), xPR = (() => { let x = xr; while (x < xr + 0.6 && hw(x) < 0.26) x += 0.005; return x; })();   /* matrículas sobre la chapa aunque el morro sea curvo */
    caja(G, 0.02, 0.11, 0.44, plano(0xf2f2f2), xPF + (C ? -0.02 : 0.006), LC ? 0.82 : C ? 0.4 : ybX(xf - 0.05) + 0.14, 0); caja(G, 0.02, 0.11, 0.48, plano(0xf2f2f2), xPR - 0.006, LC ? 1.0 : C ? 0.43 : ybX(xr + 0.05) + 0.28, 0);   // matrículas
    haces(G, xf + 0.05, fH, [-W * 0.32, W * 0.32], W);
    if (C) { const al = caja(G, 0.2, 0.06, 0.05, pintura(0x141518), xr + 0.6, 1.4, 0); al.rotation.z = 0.25; }   // alerón y antena de aleta
    if (T.rueda) { const g = new THREE.Group(); rueda(g, 0, 0, rw, 0.24, plano(0x4a4c50), 1); g.rotation.y = Math.PI / 2; g.position.set(xr - 0.14, belt * 0.55 - rw, 0); G.add(g); }
    if (!LC && T.alto && R() < 0.5) for (const sg of [-1, 1]) caja(G, L * 0.45, LC ? 0.06 : 0.04, 0.04, LC ? plastico() : cromo(), (xRF + xr) / 2 + 0.2, H + 0.03, sg * hw(0) * tumb * 0.8);   // barras de techo
    // ruedas
    const llanta = R() < 0.6 ? cromo() : plano(elige(R, [0x2a2c30, 0x8a8e94, 0x5a5d62])), ancR = T.alto ? 0.26 : 0.22;
    for (const x of [xfw, xrw]) for (const sg of [-1, 1]) rueda(G, x, sg * (hw(x) - (C ? 0.225 : ancR) / 2 - 0.012), rw, LC ? 0.27 : C ? 0.225 : ancR, LC ? plano(0x2b2d31) : C ? cromo() : llanta, sg, LC ? 6 : C ? 10 : undefined);
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const nombreColor = { 0xf2f2f0: 'blanco', 0x8f9499: 'gris', 0x55595e: 'gris oscuro', 0x16181b: 'negro', 0xc3c6c9: 'plata', 0x1f3f73: 'azul marino', 0x2f5d9a: 'azul', 0xa31f1f: 'rojo', 0x6b1820: 'granate', 0x2f4a35: 'verde', 0xc9b893: 'beige', 0xd26a1d: 'naranja', 0xe0c23a: 'amarillo', 0x3f8fb0: 'azul celeste' }[col];
    G.userData.params = { tipo: T.n, largo: L, ancho: W, alto: H, puertas: nP, color: nombreColor };
    return G;
  }

  function turismoViejo(semilla, tipo) {
    const R = rng(semilla), T = TIPOS[tipo], G = new THREE.Group();
    const L = entre(R, T.L[0], T.L[1]), W = entre(R, T.W[0], T.W[1]), H = entre(R, T.H[0], T.H[1]), rw = T.rw * entre(R, 0.97, 1.04), col = pesa(R, COLORES), P = pintura(col), cuadrado = !!T.cuadrado;
    const gc = T.alto ? 0.22 : 0.14, yb = gc + 0.1, hb = T.furgon ? 1.2 : H * (T.alto ? 0.6 : 0.62), xf = L / 2, xr = -L / 2;
    const batalla = L * entre(R, 0.6, 0.64), xfw = batalla / 2 + L * 0.03, xrw = -batalla / 2 + L * 0.03, ra = rw + 0.06;
    // dónde empieza y acaba el habitáculo
    const xA = xf - L * (T.furgon ? 0.17 : T.pickup ? 0.3 : cuadrado ? 0.24 : tipo === 'monovol' ? 0.2 : 0.32), capoF = T.furgon ? 1.02 : H * (cuadrado ? 0.6 : tipo === 'monovol' ? 0.57 : T.alto ? 0.58 : 0.53);
    const xC = T.pickup ? xA - L * 0.36 : T.cola === 'maletero' ? xr + L * 0.24 : xr + 0.12, maleteroY = hb + 0.04;
    const parab = T.furgon ? 0.55 : cuadrado ? 0.22 : tipo === 'monovol' ? 0.75 : entre(R, 0.62, 0.8), xRF = xA - parab, xRB = T.cola === 'maletero' ? xC + 0.55 : T.cola === 'hatch' ? xC + entre(R, 0.35, 0.6) : xC + 0.06;
    // carrocería baja (perfil lateral con pasos de rueda)
    const arco = (cx) => { const s = Math.max(-0.95, Math.min(0.95, (yb - rw) / ra)), t1 = Math.asin(s), out = []; for (let k = 0; k <= 12; k++) { const t = t1 + (Math.PI - 2 * t1) * k / 12; out.push([cx + ra * Math.cos(t), rw + ra * Math.sin(t)]); } return out; };
    const pts = [[xf - 0.12, yb], ...arco(xfw), ...arco(xrw), [xr + 0.1, yb], [xr, yb + 0.18],
      ...(T.pickup ? [[xr, hb], [xC, hb]] : T.cola === 'maletero' ? [[xr + 0.04, maleteroY - 0.06], [xr + 0.25, maleteroY], [xC, hb]] : [[xr + 0.02, hb]]),
      [xA, hb], [(xA + xf) / 2, (hb + capoF) / 2 + 0.03], [xf - 0.16, capoF], [xf - 0.05, capoF - 0.05], [xf + 0.02, capoF - 0.17], [xf + 0.04, yb + 0.25], [xf + 0.02, yb + 0.12]];   /* morro romo y capó alto (antes, cuña) */
    const cuerpo = extruir(pts, W - 0.12, P, 0.06); G.add(cuerpo);
    // habitáculo
    const cab = [[xA, hb - 0.02], [xRF, H - 0.07], [(xRF + xRB) / 2, H - 0.04], [xRB, H - 0.07], [xC + (T.cola === 'hatch' ? 0.02 : 0), hb - 0.02]].map(p => [p[0], p[1]]), anchoC = W * (cuadrado ? 0.9 : 0.82) - 0.12;
    G.add(extruir(cab, anchoC, P, 0.05));
    // lunas laterales (dejan los pilares) a cada lado
    const zL = anchoC / 2 + 0.051, ins = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const v0 = [xA - 0.12, hb + 0.06], v1 = [xRF - 0.05, H - 0.13], v2 = [xRB + (T.cola === 'maletero' ? 0.08 : 0.12), H - 0.13], v3 = [xC + (T.cola === 'maletero' ? 0.16 : 0.2), hb + 0.06];
    const nP = elige(R, T.puertas), xB = T.furgon ? xA - 1.15 : (v0[0] + v3[0]) / 2 + (nP === 3 ? -0.25 : 0.05);
    for (const sg of [-1, 1]) { const z = sg * zL;
      const tramo = (a, b, c, d) => { const m = cuadro([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z], cristal()); G.add(m); };
      if (T.furgon) { tramo(v0, [v0[0] - 0.1, H * 0.78], [xB + 0.06, H * 0.78], [xB + 0.06, v0[1]]); caja(G, 0.012, H * 0.7, 0.01, plastico(), xB - 1.2, H * 0.45, sg * (W / 2 + 0.004)); }   /* furgoneta: ventanilla sólo en la puerta del conductor; puerta corredera marcada */
      else { tramo(v0, v1, [xB + 0.06, v1[1]], [xB + 0.06, v0[1]]); tramo([xB - 0.06, v0[1]], [xB - 0.06, v2[1]], v2, v3); }
      // espejo
      caja(G, 0.08, 0.1, 0.16, P, xA - 0.08, hb + 0.08, sg * (W / 2 + 0.02));
      // manillas y líneas de puertas
      for (const xm of nP === 3 ? [xB + 0.3] : [xB + 0.35, xB - 0.65]) caja(G, 0.14, 0.03, 0.02, plastico(), xm, hb - 0.12, sg * (W / 2 + 0.005));
      caja(G, 0.012, hb - yb - 0.1, 0.01, plastico(), xB + 0.06, (hb + yb) / 2 + 0.02, sg * (W / 2 + 0.004)); if (nP !== 3) caja(G, 0.012, hb - yb - 0.1, 0.01, plastico(), xB - 0.95, (hb + yb) / 2 + 0.02, sg * (W / 2 + 0.004));
      if (T.moldura) caja(G, L * 0.92, 0.12, 0.02, plastico(), 0, yb + 0.06, sg * (W / 2 + 0.004));
    }
    // parabrisas y luneta (sobre las caras inclinadas)
    const lado = anchoC / 2 - 0.06, sobre = (a, b, off) => { const d = new V3(b[0] - a[0], b[1] - a[1], 0).normalize(), n = new V3(d.y, -d.x, 0).multiplyScalar(off); return [a[0] + n.x, a[1] + n.y, b[0] + n.x, b[1] + n.y]; };
    { const [ax, ay, bx, by] = sobre([xA - 0.05, hb + 0.03], [xRF + 0.02, H - 0.08], 0.062); G.add(cuadro([ax, ay, -lado], [ax, ay, lado], [bx, by, lado], [bx, by, -lado], cristal())); }
    { const [ax, ay, bx, by] = sobre([xRB - 0.02, H - 0.08], [xC + 0.05, hb + 0.04], 0.062); G.add(cuadro([ax, ay, lado], [ax, ay, -lado], [bx, by, -lado], [bx, by, lado], cristal())); }
    // morro: calandra, faros; cola: pilotos, matrícula
    const fH = capoF - 0.12;
    caja(G, 0.04, 0.14, W * 0.42, plastico(), xf + 0.03, fH - 0.1, 0);
    for (const sg of [-1, 1]) { caja(G, 0.12, 0.15, W * 0.24, faro(), xf + 0.025, fH + 0.01, sg * W * 0.31); caja(G, 0.1, 0.14, W * 0.21, piloto(), xr - 0.04, (T.cola === 'maletero' ? maleteroY : hb) - 0.15, sg * W * 0.35); }
    haces(G, xf + 0.05, fH, [-W * 0.32, W * 0.32], W);
    caja(G, 0.02, 0.11, 0.52, plano(0xf2f2f2), xf + 0.045, yb + 0.12, 0); caja(G, 0.02, 0.11, 0.52, plano(0xf2f2f2), xr - 0.03, yb + 0.25, 0);
    caja(G, 0.08, 0.12, W - 0.1, plastico(), xf + 0.01, yb + 0.02, 0); caja(G, 0.08, 0.12, W - 0.1, plastico(), xr - 0.01, yb + 0.02, 0);
    if (T.pickup) { const caj = new THREE.Group(); caja(caj, 0.06, 0.45, W - 0.14, P, xr + 0.04, hb + 0.2, 0); caja(caj, xC - xr, 0.45, 0.06, P, (xC + xr) / 2, hb + 0.2, (W - 0.14) / 2); caja(caj, xC - xr, 0.45, 0.06, P, (xC + xr) / 2, hb + 0.2, -(W - 0.14) / 2); caja(caj, xC - xr - 0.1, 0.02, W - 0.2, plastico(), (xC + xr) / 2, hb - 0.02, 0); G.add(caj); }
    if (T.rueda) { const g = new THREE.Group(); rueda(g, 0, 0, rw, 0.24, plano(0x4a4c50), 1); g.rotation.y = Math.PI / 2; g.position.set(xr - 0.16, hb * 0.55 - rw, 0); G.add(g); }
    if (T.alto && R() < 0.5) for (const sg of [-1, 1]) caja(G, L * 0.5, 0.04, 0.04, cromo(), xRF - (xRF - xRB) / 2, H + 0.04, sg * anchoC * 0.38);   // barras de techo
    // ruedas
    const llanta = R() < 0.6 ? cromo() : plano(elige(R, [0x2a2c30, 0x8a8e94, 0x5a5d62])), ancR = T.alto ? 0.26 : 0.22;
    for (const x of [xfw, xrw]) for (const sg of [-1, 1]) rueda(G, x, sg * (W / 2 - ancR / 2 - 0.02), rw, ancR, llanta, sg);
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const nombreColor = { 0xf2f2f0: 'blanco', 0x8f9499: 'gris', 0x55595e: 'gris oscuro', 0x16181b: 'negro', 0xc3c6c9: 'plata', 0x1f3f73: 'azul marino', 0x2f5d9a: 'azul', 0xa31f1f: 'rojo', 0x6b1820: 'granate', 0x2f4a35: 'verde', 0xc9b893: 'beige', 0xd26a1d: 'naranja', 0xe0c23a: 'amarillo', 0x3f8fb0: 'azul celeste' }[col];
    G.userData.params = { tipo: T.n, largo: L, ancho: W, alto: H, puertas: nP, color: nombreColor };
    return G;
  }

  /* ---------- tractor (8-dic, Carlos: «deberíamos hacer un tractor que circule por los pueblos con remolque, tanto en tierra como asfalto»)
     Rehecho con superficies continuas como los coches: capó y techo de esquinas redondas, cabina de cristal con su conductor,
     guardabarros curvos, ruedas de tacos en espiga con la llanta de color, y remolque volquete de dos ejes (grano, tierra, pacas o vacío). Sin marcas. */
  /* superficie de esquinas redondas que cambia de forma a lo largo de x: sec(x) → { w: medio ancho, yb: abajo, yt: arriba, r: radio de arriba, rb: radio de abajo } */
  function loftRR(x0, x1, n, sec, m) {
    const NA = 5, pos = [], idx = [];
    const anillo = s => { const r1 = Math.min(s.r, s.w * 0.95, (s.yt - s.yb) * 0.5), r2 = Math.min(s.rb == null ? 0.02 : s.rb, s.w * 0.95, (s.yt - s.yb) * 0.5), P = [];
      for (const [cz, cy, rr, a0, a1] of [[s.w - r1, s.yt - r1, r1, Math.PI / 2, 0], [s.w - r2, s.yb + r2, r2, 0, -Math.PI / 2], [-(s.w - r2), s.yb + r2, r2, -Math.PI / 2, -Math.PI], [-(s.w - r1), s.yt - r1, r1, Math.PI, Math.PI / 2]])
        for (let k = 0; k <= NA; k++) { const a = a0 + (a1 - a0) * k / NA; P.push([cz + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      return P; };
    const AN = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, P = anillo(sec(x)); AN.push([x, P]); for (const [z, y] of P) pos.push(x, y, z); }
    const Mn = AN[0][1].length, V = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const lados = []; for (let i = 0; i < n; i++) for (let k = 0; k < Mn; k++) { const a = i * Mn + k, b = i * Mn + (k + 1) % Mn, c = (i + 1) * Mn + k, d = (i + 1) * Mn + (k + 1) % Mn; lados.push(a, c, b, b, c, d); }
    { const n0 = V(lados[1]).sub(V(lados[0])).cross(V(lados[2]).sub(V(lados[0]))); if (n0.y < 0) for (let t = 0; t < lados.length; t += 3) { const s = lados[t + 1]; lados[t + 1] = lados[t + 2]; lados[t + 2] = s; } }   // que mire hacia fuera (el primer triángulo está arriba)
    idx.push(...lados);
    for (const [x, P] of [AN[0], AN[n]]) { const dir = (x === x0 ? -1 : 1) * Math.sign(x1 - x0), b0 = pos.length / 3, s = P.reduce((a, p) => a + p[1], 0) / P.length; pos.push(x, s, 0); for (const [z, y] of P) pos.push(x, y, z);   // tapas con sus propios vértices (arista viva)
      for (let k = 0; k < Mn; k++) { const a = b0 + 1 + k, b = b0 + 1 + (k + 1) % Mn, nx = V(a).sub(V(b0)).cross(V(b).sub(V(b0))).x; if (nx * dir > 0) idx.push(b0, a, b); else idx.push(b0, b, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const nr = g.attributes.normal; const capA = Mn * (n + 1); for (let c = 0; c < 2; c++) { const x = c ? AN[n][0] : AN[0][0], dir = (c ? 1 : -1) * Math.sign(x1 - x0), b0 = capA + c * (Mn + 1); for (let k = 0; k <= Mn; k++) nr.setXYZ(b0 + k, dir, 0, 0); } }
    return new THREE.Mesh(g, m); }
  function guardabarros(x, y, z, r0, r1, a0, a1, ancho, m) { const s = new THREE.Shape(), N = 28;
    for (let k = 0; k <= N; k++) { const a = a0 + (a1 - a0) * k / N; k ? s.lineTo(Math.cos(a) * r1, Math.sin(a) * r1) : s.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); }
    for (let k = N; k >= 0; k--) { const a = a0 + (a1 - a0) * k / N; s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
    const g = new THREE.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -ancho / 2);
    const me = new THREE.Mesh(g, m); me.position.set(x, y, z); return me; }
  function viga(G, a, b, g, m) { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), o = new THREE.Mesh(new THREE.BoxGeometry(g, L, g), m);
    o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); G.add(o); return o; }
  function ruedaTractor(G, x, z, r, ancho, llanta, lado) { const W = new THREE.Group();
    const n = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, ancho * 0.92, 36), goma()); n.rotation.x = Math.PI / 2; W.add(n);   // (el primero: así lo encuentra el tráfico para hacerla girar)
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, ancho * 0.09, 8, 36), goma()); t.position.z = s * ancho * 0.4; W.add(t); }   // hombros redondeados
    const nt = Math.round(r * 24); for (let k = 0; k < nt; k++) for (const sgz of [-1, 1]) { const a = (k + (sgz > 0 ? 0.5 : 0)) / nt * Math.PI * 2, t = new THREE.Mesh(new THREE.BoxGeometry(r * 0.13, r * 0.11, ancho * 0.5), goma());
      t.position.set(Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, sgz * ancho * 0.23); t.rotation.z = a; t.rotation.y = sgz * 0.5; W.add(t); }   // tacos en espiga
    const ll = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, ancho * 0.7, 28), llanta); ll.rotation.x = Math.PI / 2; W.add(ll);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, ancho * 0.74, 28), plano(0x3a3c40)); pl.rotation.x = Math.PI / 2; W.add(pl);   // fondo del plato
    const di = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.46, 0.03, 28), llanta); di.rotation.x = Math.PI / 2; di.position.z = lado * ancho * 0.36; W.add(di);   // disco
    const nh = 8; for (let k = 0; k < nh; k++) { const a = k / nh * Math.PI * 2, h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.055, r * 0.055, 0.035, 10), plano(0x2a2c30)); h.rotation.x = Math.PI / 2; h.position.set(Math.cos(a) * r * 0.31, Math.sin(a) * r * 0.31, lado * ancho * 0.37); W.add(h); }   // agujeros
    const cu = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.18, ancho * 0.9, 14), plano(0x55585d)); cu.rotation.x = Math.PI / 2; cu.position.z = lado * 0.04; W.add(cu);
    W.position.set(x, r, z); G.add(W); return W; }
  /* color, llanta */
  const COL_TRACTOR = [[[0xb3261e, 0x9aa0a6, 'rojo'], 3], [[0x2f7a3a, 0xe2c22a, 'verde'], 3], [[0x1f4f9a, 0xd9d9d4, 'azul'], 2], [[0xd8641e, 0x2a2c30, 'naranja'], 1.5], [[0x8f969c, 0x2a2c30, 'gris'], 1], [[0x6b2a1e, 0xd9d9d4, 'granate'], 0.6], [[0x1d6b4a, 0xd9d9d4, 'verde oscuro'], 1]];
  function tractor(semilla, apero) {
    const R = rng(semilla), G = new THREE.Group(), ent = pesa(R, COL_TRACTOR), col = ent[0], P = pintura(col), llanta = pintura(ent[1]), oscuro = plano(0x2b2d31), gris = plano(0x55585d), negro = plano(0x1c1d20);
    const rr = entre(R, 0.76, 0.84), rf = rr * entre(R, 0.6, 0.65), wb = entre(R, 2.35, 2.55), xr0 = -0.95, xf0 = xr0 + wb, via = entre(R, 0.86, 0.92), viaF = via - 0.05;
    // --- capó: de la cabina al morro, un poco más bajo y estrecho delante, con la nariz redonda
    const xC = 0.1, xN = xf0 + entre(R, 0.5, 0.6), yB = 0.8, yT = entre(R, 1.5, 1.62), hwH = entre(R, 0.4, 0.45);
    const secH = x => { const u = Math.max(0, Math.min(1, (x - xC) / (xN - xC))), q = Math.max(0, (u - 0.88) / 0.12); return { w: hwH * (1 - 0.06 * u) - 0.07 * q * q, yb: yB, yt: yT - 0.08 * u - 0.2 * q * q, r: 0.17, rb: 0.03 }; };
    G.add(loftRR(xC, xN, 36, secH, P));
    { const s = secH(xN), gh = s.yt - s.yb - 0.12;
      caja(G, 0.03, gh, 2 * s.w - 0.1, negro, xN + 0.005, s.yb + 0.04 + gh / 2, 0);   // calandra
      for (let k = 0; k < 7; k++) caja(G, 0.02, 0.018, 2 * s.w - 0.14, gris, xN + 0.02, s.yb + 0.1 + k * (gh - 0.1) / 6, 0);
      for (const sg of [-1, 1]) caja(G, 0.035, 0.07, 0.17, faro(), xN + 0.01, s.yt - 0.12, sg * (s.w - 0.16));
      haces(G, xN + 0.05, s.yt - 0.12, [-(s.w - 0.16), s.w - 0.16], 1.6);
      const xl = xN - 0.45, sl = secH(xl); for (const sg of [-1, 1]) { caja(G, 0.6, 0.32, 0.01, negro, xl, yB + 0.33, sg * (sl.w + 0.004)); for (let k = 0; k < 5; k++) caja(G, 0.58, 0.016, 0.014, gris, xl, yB + 0.2 + k * 0.065, sg * (sl.w + 0.008)); } }   // rejillas laterales
    caja(G, xN - xr0 + 0.05, 0.36, 0.56, oscuro, (xN + xr0) / 2, 0.62, 0);   // bastidor y motor
    caja(G, 0.14, 0.14, 2 * viaF - 0.2, oscuro, xf0, rf, 0);   // eje delantero
    if (R() < 0.6) { caja(G, 0.32, 0.4, 0.86, gris, xN + 0.2, 0.72, 0); for (let k = 0; k < 4; k++) caja(G, 0.33, 0.012, 0.87, oscuro, xN + 0.2, 0.56 + k * 0.1, 0); }   // contrapesos
    // --- cabina: cristal por los cuatro lados, postes, techo redondeado
    const c0 = -1.38, c1 = 0.22, fl = 1.28, top = entre(R, 2.64, 2.78), cw = 0.64, techo = R() < 0.5 ? pintura(0xeeeeea) : P;
    caja(G, c1 - c0 + 0.06, 0.12, 2 * cw + 0.04, oscuro, (c0 + c1) / 2, fl - 0.04, 0);   // suelo
    const vid = mat('vidTr2', () => new THREE.MeshPhongMaterial({ color: 0x4e6672, transparent: true, opacity: 0.34, shininess: 140, specular: 0xaabbcc, side: THREE.DoubleSide, depthWrite: false }));
    const hV = top - fl - 0.02, yV = fl + 0.02 + hV / 2;
    caja(G, c1 - c0, hV, 0.01, vid, (c0 + c1) / 2, yV, cw); caja(G, c1 - c0, hV, 0.01, vid, (c0 + c1) / 2, yV, -cw); caja(G, 0.01, hV, 2 * cw, vid, c1, yV, 0); caja(G, 0.01, hV - 0.25, 2 * cw, vid, c0, yV + 0.12, 0);
    for (const [x, z] of [[c0, -cw], [c0, cw], [c1, -cw], [c1, cw]]) caja(G, 0.07, top - fl, 0.07, negro, x, (fl + top) / 2, z);   // postes
    for (const s of [-1, 1]) { caja(G, 0.04, top - fl - 0.05, 0.03, negro, c1 - 0.72, (fl + top) / 2, s * cw); caja(G, 0.04, 0.05, 0.03, negro, c1 - 0.08, fl + 0.95, s * (cw + 0.02)); caja(G, c1 - c0, 0.04, 0.03, negro, (c0 + c1) / 2, fl + 0.06, s * cw); }   // marco de la puerta, manilla y zócalo
    caja(G, 0.03, 0.04, 2 * cw, negro, c1, fl + 0.06, 0); caja(G, 0.03, 0.2, 2 * cw, negro, c0, fl + 0.1, 0);
    G.add(loftRR(c0 - 0.12, c1 + 0.15, 12, x => { const u = (x - (c0 - 0.12)) / (c1 + 0.27 - c0); return { w: cw + 0.1 - 0.03 * Math.pow(Math.abs(2 * u - 1), 6), yb: top - 0.01, yt: top + 0.15 - 0.05 * Math.pow(Math.abs(2 * u - 1), 4), r: 0.07, rb: 0.015 }; }, techo));
    for (const sg of [-1, 1]) { caja(G, 0.06, 0.08, 0.15, faro(), c1 + 0.16, top + 0.04, sg * cw * 0.55); caja(G, 0.06, 0.08, 0.15, faro(), c0 - 0.13, top + 0.04, sg * cw * 0.55); }   // focos de trabajo
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.13, 14), mat('rotativo', () => new THREE.MeshPhongMaterial({ color: 0xff8c1a, emissive: 0xff7a00, emissiveIntensity: 0.4 }))); b.position.set((c0 + c1) / 2 - 0.2, top + 0.22, -cw * 0.55); G.add(b); }
    for (const sg of [-1, 1]) { viga(G, [c1 - 0.02, top - 0.32, sg * cw], [c1 + 0.05, top - 0.3, sg * (cw + 0.38)], 0.025, negro); caja(G, 0.035, 0.3, 0.17, negro, c1 + 0.05, top - 0.42, sg * (cw + 0.42)); }   // retrovisores
    { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, top + 0.3 - yT + 0.1, 12), gris); e.position.set(c1 + 0.1, (yT - 0.1 + top + 0.3) / 2, cw - 0.08); G.add(e); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.12, 12), oscuro); t.position.set(c1 + 0.1, top + 0.3, cw - 0.08); G.add(t); }   // escape
    for (const k of [0, 1]) caja(G, 0.3, 0.035, 0.16, gris, c1 - 0.15, 0.62 + k * 0.36, -(cw + 0.06));   // estribos
    // --- dentro: asiento, volante y conductor
    caja(G, 0.45, 0.1, 0.48, negro, -0.62, fl + 0.42, 0); caja(G, 0.1, 0.55, 0.46, negro, -0.86, fl + 0.72, 0);
    { const v = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 6, 18), negro); v.position.set(-0.08, fl + 0.88, 0); v.rotation.y = Math.PI / 2; v.rotation.x = 0.5; G.add(v); viga(G, [-0.08, fl + 0.85, 0], [0.12, fl + 0.3, 0], 0.05, negro); }
    { const ropa = plano(elige(R, [0x2a3a5a, 0x3a4a3a, 0x5a4a3a, 0x8a2a24, 0x40444a])), piel = plano(0xd6a57f), xs = -0.62, ys = fl + 0.48;
      const tor = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.5, 0.38), ropa); tor.position.set(xs - 0.04, ys + 0.3, 0); tor.rotation.z = -0.12; G.add(tor);
      const ca = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), piel); ca.position.set(xs + 0.02, ys + 0.7, 0); G.add(ca);
      if (R() < 0.6) { const go = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), plano(elige(R, [0x2a3a5a, 0xe8e4da, 0x8a2a24, 0x2b2d31]))); go.position.set(xs + 0.02, ys + 0.72, 0); G.add(go); caja(G, 0.12, 0.015, 0.16, go.material, xs + 0.12, ys + 0.73, 0); }   // gorra
      for (const s of [-1, 1]) { viga(G, [xs, ys + 0.45, s * 0.17], [-0.12, fl + 0.9, s * 0.16], 0.08, ropa); viga(G, [xs + 0.02, ys + 0.02, s * 0.12], [xs + 0.4, ys + 0.04, s * 0.12], 0.13, plano(0x2b3340)); viga(G, [xs + 0.4, ys + 0.04, s * 0.12], [xs + 0.48, fl + 0.08, s * 0.12], 0.11, plano(0x2b3340)); } }
    // --- guardabarros: grandes detrás, pequeños delante; pilotos en la trasera de los grandes
    for (const sg of [-1, 1]) { G.add(guardabarros(xr0, rr, sg * via, rr + 0.04, rr + 0.09, Math.PI * 0.18, Math.PI * 0.95, 0.6, P));
      G.add(guardabarros(xf0, rf, sg * viaF, rf + 0.04, rf + 0.075, Math.PI * 0.22, Math.PI * 0.82, 0.36, P));
      caja(G, (via - 0.3 - cw) > 0 ? 0.9 : 0.9, 0.04, Math.max(0.05, via - 0.3 - cw + 0.02), P, xr0 - 0.1, rr + 0.62, sg * (cw + (via - 0.3 - cw) / 2));   // chapa entre guardabarros y cabina
      const a = Math.PI * 0.9, px = xr0 + Math.cos(a) * (rr + 0.1), py = rr + Math.sin(a) * (rr + 0.1); caja(G, 0.05, 0.09, 0.14, piloto(), px - 0.02, py, sg * (via + 0.18)); caja(G, 0.05, 0.07, 0.1, brillo(0xff9a1a), px - 0.02, py, sg * (via + 0.05)); }
    // --- ruedas
    for (const sg of [-1, 1]) { ruedaTractor(G, xr0, sg * via, rr, 0.5, llanta, sg); ruedaTractor(G, xf0, sg * viaF, rf, 0.32, llanta, sg); }
    // --- detrás: enganche y tripuntal
    const xH = xr0 - rr * 0.72; caja(G, 0.26, 0.14, 0.3, oscuro, xH + 0.1, 0.62, 0);
    for (const s of [-1, 1]) viga(G, [xr0 - 0.1, 0.5, s * 0.34], [xr0 - 0.95, 0.42, s * 0.42], 0.06, oscuro);
    viga(G, [xr0 - 0.25, 1.15, 0], [xr0 - 0.8, 1.0, 0], 0.06, oscuro);
    // --- aperos
    const ap = apero === 'todos' || !apero ? elige(R, ['solo', 'remolque', 'remolque', 'arado', 'pala']) : apero, colA = pesa(R, [[0xb3261e, 2], [0x3b7a3b, 1], [0x5a6b7a, 2], [0x8a6a3a, 1], [0xc9c3b4, 1], [col, 2]]);
    let carga = null;
    if (ap === 'remolque') { const RQ = new THREE.Group(); RQ.name = 'remolque';   /* 8-dic (Carlos: «¿puedes hacer que gire el remolque?»): pieza aparte que gira en el enganche */ const PA = pintura(colA), xb0 = xr0 - rr - 0.55, Lb = entre(R, 3.6, 4.4), xb1 = xb0 - Lb, xm = (xb0 + xb1) / 2, yb = 1.0, hs = entre(R, 0.55, 0.8), hwB = 1.08, rT = 0.43;
      caja(RQ, Lb, 0.08, 2 * hwB, PA, xm, yb, 0);   // suelo
      for (const s of [-1, 1]) { caja(RQ, Lb, hs, 0.05, PA, xm, yb + hs / 2, s * hwB); caja(RQ, Lb + 0.05, 0.07, 0.1, PA, xm, yb + hs, s * hwB);   // laterales y su remate
        const nR = Math.round(Lb / 0.62); for (let k = 0; k <= nR; k++) caja(RQ, 0.05, hs, 0.04, PA, xb1 + 0.03 + k * (Lb - 0.06) / nR, yb + hs / 2, s * (hwB + 0.035));   // nervios
        caja(RQ, Lb, 0.06, 0.04, PA, xm, yb + 0.03, s * (hwB + 0.035)); }
      caja(RQ, 0.06, hs + 0.18, 2 * hwB + 0.1, PA, xb0, yb + (hs + 0.18) / 2, 0);   // frontal (más alto)
      caja(RQ, 0.06, hs, 2 * hwB + 0.06, PA, xb1, yb + hs / 2, 0); caja(RQ, 0.08, 0.06, 2 * hwB + 0.1, oscuro, xb1 - 0.02, yb + hs, 0);   // compuerta y bisagra
      for (const s of [-1, 1]) caja(RQ, Lb - 0.2, 0.18, 0.12, oscuro, xm, yb - 0.13, s * 0.48);   // largueros
      for (const s of [-1, 1]) viga(RQ, [xb0 + 0.05, yb - 0.13, s * 0.48], [xH - 0.08, 0.64, s * 0.04], 0.1, oscuro);   // lanza en A
      const xe = xm + 0.15; for (const dx of [-0.52, 0.52]) { caja(RQ, 0.1, 0.1, 2 * hwB - 0.1, oscuro, xe + dx, rT, 0); for (const s of [-1, 1]) rueda(RQ, xe + dx, s * (hwB - 0.2), rT, 0.3, plano(0x9aa0a6), s, 6); }
      for (const s of [-1, 1]) RQ.add(guardabarros(xe, rT - 0.02, s * (hwB - 0.2), 0.5, 0.53, Math.PI * 0.1, Math.PI * 0.9, 0.36, oscuro));
      for (const s of [-1, 1]) { caja(RQ, 0.04, 0.1, 0.18, piloto(), xb1 - 0.05, yb - 0.08, s * (hwB - 0.18)); caja(RQ, 0.04, 0.07, 0.1, brillo(0xff9a1a), xb1 - 0.05, yb - 0.08, s * (hwB - 0.4)); }
      caja(RQ, 0.03, 0.11, 0.34, plano(0xe8e6df), xb1 - 0.05, yb - 0.1, 0);   // matrícula
      carga = elige(R, ['grano', 'tierra', 'pacas', 'vacio', 'grano']);
      if (carga === 'grano' || carga === 'tierra') { const mo = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), plano(carga === 'grano' ? 0xcfa94e : 0x6e5638)); mo.scale.set(Lb / 2 - 0.06, entre(R, 0.35, 0.6), hwB - 0.05); mo.position.set(xm, yb + hs * 0.7, 0); RQ.add(mo);
        caja(RQ, Lb - 0.08, hs * 0.7, 2 * hwB - 0.08, mo.material, xm, yb + hs * 0.35 + 0.04, 0); }
      if (carga === 'pacas') { const paja = plano(0xd6b85c), paja2 = plano(0xc4a54e); const nx = Math.floor((Lb - 0.1) / 0.95), capas = R() < 0.5 ? 2 : 3;
        for (let c = 0; c < capas; c++) for (let i = 0; i < nx; i++) for (const z of [-0.5, 0, 0.5]) { if (c === capas - 1 && R() < 0.2) continue; caja(RQ, 0.9, 0.42, 0.46, (i + c) % 2 ? paja : paja2, xb1 + 0.05 + 0.475 + i * 0.95, yb + 0.25 + c * 0.43, z); } } 
      const hx = xH - 0.08; for (const o of RQ.children) o.position.x -= hx; RQ.position.set(hx, 0, 0); RQ.userData.D = hx - xe; G.add(RQ); }   /* D: del enganche al centro de los ejes */
    if (ap === 'arado') { const PA = pintura(colA), x0 = xr0 - rr - 0.3; caja(G, 0.15, 0.15, 2.2, PA, x0 - 0.2, 0.75, 0); caja(G, 1.8, 0.12, 0.14, PA, x0 - 1.1, 0.65, 0.2);
      for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18), cromo()); d.position.set(x0 - 0.4 - k * 0.45, 0.35, -0.6 + k * 0.38); d.rotation.x = Math.PI / 2; d.rotation.y = 0.35; d.rotation.z = 0.25; G.add(d); caja(G, 0.06, 0.4, 0.06, PA, x0 - 0.4 - k * 0.45, 0.58, -0.6 + k * 0.38); } }
    if (ap === 'pala') { for (const sg of [-1, 1]) viga(G, [xC - 0.1, 1.45, sg * (hwH + 0.14)], [xN + 0.75, 0.55, sg * (hwH + 0.14)], 0.12, P);
      const xb = xN + 0.85; caja(G, 0.08, 0.6, 2.1, plano(0x6a6d72), xb + 0.3, 0.45, 0); caja(G, 0.55, 0.06, 2.1, plano(0x6a6d72), xb + 0.05, 0.16, 0); for (const sg of [-1, 1]) caja(G, 0.6, 0.6, 0.05, plano(0x6a6d72), xb + 0.05, 0.45, sg * 1.03); }
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    G.userData.params = { tipo: 'Tractor', apero: { solo: 'solo', remolque: 'con remolque', arado: 'con arado', pala: 'con pala' }[ap] + (carga ? ' (' + { grano: 'grano', tierra: 'tierra', pacas: 'pacas', vacio: 'vacío' }[carga] + ')' : ''), color: ent[2] };
    return G;
  }

  /* ---------- moto (8-dic, Carlos: «el modelo viejo tenía motos»): rehecha con piezas redondeadas (depósito, asiento, colín, carenado),
     motor, basculante, horquilla inclinada y escape; el piloto con miembros redondeados y casco con visera. Scooter, carretera y trail. */
  const COL_MOTO = [[0x16181b, 4], [0xf2f2f0, 2], [0xa31f1f, 2], [0x1f4f9a, 1.5], [0x8f9499, 1.5], [0xd26a1d, 1], [0x2f4a35, 0.8], [0xe0c23a, 0.6]];
  function miembro(G, a, b, r, m) { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, L), 4, 10), m);
    o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); G.add(o); return o; }
  function moto(semilla, tipo, conP) {
    const R = rng(semilla), G = new THREE.Group(), t = tipo === 'todas' || !tipo ? elige(R, ['scooter', 'naked', 'naked', 'trail']) : tipo, col = pesa(R, COL_MOTO), P = pintura(col), negro = plano(0x1c1d20), gris = plano(0x4a4c50), metal = cromo();
    const S = t === 'scooter', TR_ = t === 'trail';
    const rF = S ? 0.25 : TR_ ? 0.39 : 0.31, rR = S ? 0.25 : TR_ ? 0.36 : 0.31, wb = S ? 1.32 : TR_ ? 1.52 : 1.42, xR = -wb / 2, xF = wb / 2;
    const yS = S ? 0.78 : TR_ ? 0.9 : 0.82, xH = xF - (S ? 0.3 : TR_ ? 0.36 : 0.32), yH = S ? 0.98 : TR_ ? 1.12 : 1.0, yM = S ? 1.06 : TR_ ? 1.2 : 1.06, xM = xH - 0.06;
    rueda(G, xR, 0, rR, S ? 0.13 : 0.17, plano(0x2e3034), 1, S ? 5 : 6); rueda(G, xF, 0, rF, S ? 0.12 : 0.11, plano(0x2e3034), 1, S ? 5 : 6);
    for (const s of [-1, 1]) { miembro(G, [xF, rF, s * 0.085], [xH + 0.03, yH - 0.04, s * 0.085], 0.024, S ? negro : metal); }   // horquilla
    caja(G, 0.06, 0.08, 0.22, gris, xH + 0.02, yH, 0);   // tija
    G.add(guardabarros(xF, rF, 0, rF + 0.03, rF + 0.055, Math.PI * (TR_ ? 0.3 : 0.15), Math.PI * (TR_ ? 0.75 : 0.85), S ? 0.15 : 0.13, TR_ ? P : negro));   // guardabarros delantero
    if (S) {   // scooter: escudo delantero, plataforma y cuerpo trasero redondeado
      G.add(loftRR(xH - 0.14, xH + 0.04, 6, x => ({ w: 0.2, yb: 0.32 + (x - xH + 0.14) * 0.4, yt: 1.0, r: 0.08, rb: 0.05 }), P));
      G.add(loftRR(-0.3, xH - 0.14, 6, () => ({ w: 0.16, yb: 0.24, yt: 0.34, r: 0.04, rb: 0.03 }), P));
      G.add(loftRR(xR - 0.18, -0.25, 16, x => { const u = (x - (xR - 0.18)) / (-0.25 - xR + 0.18); return { w: 0.17 * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 1.3))), yb: 0.36 + 0.1 * (1 - u), yt: yS - 0.02 + 0.05 * (1 - u) - 0.2 * Math.pow(Math.max(0, (0.15 - u) / 0.15), 2), r: 0.12, rb: 0.05 }; }, P));
      G.add(loftRR(xR + 0.05, -0.3, 10, x => ({ w: 0.15, yb: yS - 0.02, yt: yS + 0.08 + (x < xR + 0.4 ? 0.04 : 0), r: 0.06, rb: 0.02 }), negro));   // asiento
      caja(G, 0.4, 0.2, 0.14, gris, xR + 0.2, rR + 0.05, 0.12); { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.38, 12), gris); e.position.set(xR + 0.05, 0.3, -0.14); e.rotation.z = Math.PI / 2 - 0.15; G.add(e); }   // motor-basculante y escape
      { const f = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), faro()); f.scale.set(0.6, 0.8, 1.4); f.position.set(xH + 0.06, yH - 0.08, 0); G.add(f); }
    } else {
      // bastidor, basculante, motor
      for (const s of [-1, 1]) { miembro(G, [xH, yH - 0.02, s * 0.07], [-0.15, 0.48, s * 0.11], 0.03, TR_ ? negro : gris); miembro(G, [-0.12, 0.46, s * 0.11], [xR, rR, s * 0.1], 0.028, gris); }
      miembro(G, [-0.12, 0.5, 0], [-0.4, yS - 0.05, 0], 0.035, negro);   // amortiguador
      G.add(loftRR(-0.25, 0.28, 8, x => ({ w: 0.15, yb: 0.3 + (TR_ ? 0.05 : 0), yt: 0.6, r: 0.05, rb: 0.04 }), gris));   // cárter y cilindros
      for (let k = 0; k < 5; k++) caja(G, 0.012, 0.02, 0.32, plano(0x6a6d72), 0.05 + k * 0.045, 0.58, 0);   // aletas
      { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, TR_ ? 0.55 : 0.45, 14), TR_ ? gris : metal); e.position.set(xR + 0.28, TR_ ? yS - 0.15 : 0.42, -0.18); e.rotation.z = Math.PI / 2 - (TR_ ? 0.35 : 0.22); G.add(e); miembro(G, [0.1, 0.38, -0.1], [xR + 0.5, TR_ ? yS - 0.22 : 0.37, -0.18], 0.025, metal); }   // escape
      // depósito, asiento y colín
      G.add(loftRR(-0.28, 0.33, 14, x => { const u = (x + 0.28) / 0.61; return { w: 0.17 * (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.1))), yb: yS - 0.12 + 0.12 * u, yt: yS + 0.1 + 0.1 * u, r: 0.09, rb: 0.03 }; }, P));
      G.add(loftRR(-0.72, -0.25, 10, x => ({ w: 0.135, yb: yS - 0.04, yt: yS + 0.06 + (x < -0.5 ? 0.03 : 0), r: 0.05, rb: 0.02 }), negro));
      G.add(loftRR(xR - (TR_ ? 0.02 : 0.1), -0.55, 10, x => { const u = (x - xR) / (-0.55 - xR); return { w: 0.08 + 0.06 * Math.max(0, u), yb: yS - 0.1 + 0.08 * (1 - u), yt: yS + 0.02 + 0.06 * (1 - u), r: 0.04, rb: 0.02 }; }, P));
      G.add(guardabarros(xR, rR, 0, rR + 0.03, rR + 0.05, Math.PI * 0.45, Math.PI * 0.8, 0.14, negro));
      if (TR_) { G.add(loftRR(xH - 0.05, xH + 0.2, 6, x => ({ w: 0.17, yb: yH - 0.22, yt: yH + 0.05 - (x - xH) * 0.6, r: 0.06, rb: 0.04 }), P));   // carenado y pantalla
        const pa = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.3, 0.3), cristal()); pa.position.set(xH + 0.04, yH + 0.2, 0); pa.rotation.z = 0.4; G.add(pa);
        for (const s of [-1, 1]) caja(G, 0.03, 0.06, 0.08, faro(), xH + 0.2, yH - 0.06, s * 0.06); }
      else { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.1, 18), negro); f.rotation.z = Math.PI / 2; f.position.set(xH + 0.12, yH - 0.06, 0); G.add(f);
        const fl = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), faro()); fl.rotation.y = Math.PI / 2; fl.position.set(xH + 0.175, yH - 0.06, 0); G.add(fl); }
      for (const s of [-1, 1]) caja(G, 0.05, 0.02, 0.04, gris, -0.2, 0.36, s * 0.17);   // estriberas
    }
    // manillar, retrovisores, piloto trasero
    miembro(G, [xM, yM, -(TR_ ? 0.42 : 0.36)], [xM, yM, TR_ ? 0.42 : 0.36], 0.014, negro);
    for (const s of [-1, 1]) { miembro(G, [xM, yM, s * 0.22], [xM - 0.02, yM + 0.22, s * 0.3], 0.008, negro); caja(G, 0.02, 0.06, 0.1, negro, xM - 0.02, yM + 0.24, s * 0.31); }
    caja(G, 0.03, 0.04, 0.1, piloto(), S ? xR - 0.19 : xR - (TR_ ? 0.03 : 0.11), yS + (S ? 0.02 : 0.0), 0);
    caja(G, 0.015, 0.1, 0.15, plano(0xe8e6df), xR - 0.05, S ? 0.55 : rR + 0.3, 0);   // matrícula
    haces(G, xH + 0.2, yH - 0.06, [0], 0.8);
    // piloto
    const conPiloto = R() < 0.75 || conP === true;   /* en el tráfico siempre llevan piloto */
    if (conPiloto) { const ropa = plano(elige(R, [0x23262b, 0x3a3f47, 0x5a3a2a, 0x2a3a5a, 0x6a6d72, 0x7a2a24])), casco = pintura(elige(R, [0x16181b, 0xf2f2f0, 0xa31f1f, 0x1f4f9a, 0x8f9499, col])), pant = plano(elige(R, [0x23262b, 0x2a3a5a, 0x3a3f47])), bota = negro, guante = negro;
      const xs = S ? xR + 0.42 : -0.42, ys = yS + 0.1, inc = S ? 0.08 : TR_ ? 0.22 : 0.36;
      const hom = [xs + Math.sin(inc) * 0.5, ys + Math.cos(inc) * 0.5];
      miembro(G, [xs, ys + 0.1, 0], [hom[0], hom[1] - 0.08, 0], 0.15, ropa);   // tronco
      const cab = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), casco); cab.position.set(hom[0] + 0.05, hom[1] + 0.18, 0); cab.scale.set(1.1, 1, 0.95); G.add(cab);
      const vis = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 10, Math.PI - 0.9, 1.8, 1.1, 0.75), cristal()); vis.position.copy(cab.position); vis.scale.copy(cab.scale); G.add(vis);
      for (const s of [-1, 1]) { const co = [xM - 0.02, yM, s * (TR_ ? 0.36 : 0.3)], cod = [(hom[0] + co[0]) / 2 - 0.02, (hom[1] + co[1]) / 2 - 0.06, s * 0.24];
        miembro(G, [hom[0], hom[1] - 0.04, s * 0.18], cod, 0.05, ropa); miembro(G, cod, co, 0.042, ropa); miembro(G, co, [co[0] + 0.02, co[1], co[2]], 0.04, guante);   // brazos
        const rod = S ? [xs + 0.4, ys + 0.12, s * 0.17] : [xs + 0.36, ys - 0.02, s * 0.17], pie = S ? [xs + 0.55, 0.38, s * 0.15] : [-0.18, 0.4, s * 0.19];
        miembro(G, [xs + 0.02, ys + 0.02, s * 0.11], rod, 0.075, pant); miembro(G, rod, pie, 0.058, pant); miembro(G, pie, [pie[0] + 0.12, pie[1] - 0.02, pie[2]], 0.045, bota); } }   // piernas
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    G.userData.params = { tipo: { scooter: 'Scooter', naked: 'Moto de carretera', trail: 'Trail' }[t], piloto: conPiloto ? 'con piloto' : 'aparcada' };
    return G;
  }

  const ZONAS = [['todos', 'Todos'], ...Object.entries(TIPOS).map(([k, t]) => [k, t.n])];
  window.VehGen = { util: { rng, entre, elige }, turismo, tractor, moto, ponerNoche, TIPOS, ESPECIALES, CATEGORIAS: [
    { id: 'turismos', nombre: 'Turismos', desc: 'Utilitario, compacto, berlina, ranchera, SUV, furgoneta mixta, todoterreno y pick-up. Colores en la proporción de la calle; sin marcas.', zonas: ZONAS, n: 24, columnas: 6, separacion: 7,
      crear: (s, z) => turismo(s, z === 'todos' || !TIPOS[z] ? Object.keys(TIPOS)[s % Object.keys(TIPOS).length] : z), etiquetas: {} },
    { id: 'tractores', nombre: 'Tractores', desc: 'Tractor con cabina, ruedas de tacos y rotativo; solo o con remolque, arado o pala. Colores genéricos, sin marcas.', zonas: [['todos', 'Todos'], ['solo', 'Solo'], ['remolque', 'Con remolque'], ['arado', 'Con arado'], ['pala', 'Con pala']], n: 12, columnas: 4, separacion: 14, crear: (s, z) => tractor(s, z), etiquetas: {} },
    { id: 'motos', nombre: 'Motos', desc: 'Scooter, moto de carretera y trail; la mayoría con piloto.', zonas: [['todas', 'Todas'], ['scooter', 'Scooter'], ['naked', 'Carretera'], ['trail', 'Trail']], n: 18, columnas: 6, separacion: 3.5, crear: (s, z) => moto(s, z), etiquetas: {} },
  ] };

  /* botón Noche de la galería: baja la luz de la escena y enciende faros */
  addEventListener('load', () => { const b = document.getElementById('noche'); if (!b) return; let luces = null;
    b.onclick = () => { const g = window.__galeria && __galeria.grupo; if (!g) return; const esc = g.parent; if (!luces) { luces = []; esc.traverse(o => { if (o.isLight) luces.push([o, o.intensity]); }); luces.fondo = esc.background.clone(); luces.niebla = esc.fog.color.clone(); }
      const on = !NOCHE; ponerNoche(on, esc); for (const [l, i] of luces) l.intensity = on ? i * (l.isDirectionalLight ? 0.04 : 0.12) : i; esc.background.copy(on ? new THREE.Color(0x0b1220) : luces.fondo); esc.fog.color.copy(on ? new THREE.Color(0x0b1220) : luces.niebla); b.textContent = on ? 'Día' : 'Noche'; }; });
})();
