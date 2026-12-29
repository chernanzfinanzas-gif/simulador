/* 6-dic (Carlos: «que se pueda elegir época del año, hora (si no está metido hay que hacer los cielos de atardecer, de noche con estrellas y luna, lluvia y sus efectos)»).
   Cielo del motor: cúpula con el degradado según la altura del sol (día, amanecer/atardecer, noche), el sol, las estrellas, la luna en su fase real,
   nubes, niebla y lluvia (gotas, cielo encapotado, bruma, asfalto mojado). La luz del sol y la del cielo siguen a la hora.
   Uso: CIELO.iniciar({ esc, cam, sol, hemi }); CIELO.poner({ hora, fecha, tiempo }); CIELO.paso(dt) en cada fotograma. */
window.CIELO = (function () {
  const LAT = 40.8 * Math.PI / 180;
  let E = null, cupula, estrellas, luna, lluvia, ajustes = { hora: null, fecha: null, tiempo: 'no' }, ultimaClave = '';
  const C = h => new THREE.Color(h), mezcla = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
  function hoyHora() { const n = new Date(); return n.getHours() + n.getMinutes() / 60; }
  function diaDelAnyo(f) { const d = f || new Date(), i = new Date(d.getFullYear(), 0, 0); return Math.floor((d - i) / 864e5); }
  /* posición del sol (hora solar ≈ hora oficial − 1 en invierno, − 2 en verano en Madrid; aquí basta con aproximarla) */
  function solEn(hora, f) { const n = diaDelAnyo(f), dec = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI / 365 * (n + 10)), verano = n > 88 && n < 300, hs = hora - (verano ? 2 : 1) + 0.25;
    const H = (hs - 12) * 15 * Math.PI / 180, el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.sin(LAT) * Math.cos(H) - Math.tan(dec) * Math.cos(LAT));   /* 29-dic P168: estaba girado media vuelta (a mediodía el sol salía por el norte y se ponía por el este) */   /* 0 = sur, positivo hacia el oeste */
    return { el, az }; }
  /* dirección en la escena (x = este, y = arriba, z = −norte) */
  const dirDe = (el, az) => new THREE.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
  /* fase de la luna: 0 nueva, 0,5 llena (luna nueva de referencia: 6-ene-2000 18:14 UTC; mes sinódico 29,53 días) */
  function faseLuna(f) { const d = ((f || new Date()) - Date.UTC(2000, 0, 6, 18, 14)) / 864e5; return ((d % 29.530588) + 29.530588) % 29.530588 / 29.530588; }
  /* 28-dic (Carlos: «el cielo despejado podría aprovecharse con alguna nube, está demasiado claro»): nubes sueltas en la cúpula, de un ruido suave sin costuras calculado una sola vez. window.SIN_NUBES = true las quita */
  function texNubes() { const N = 256, V = new Float32Array(N * N), D = new Uint8Array(N * N * 4); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; let am = 1;
    for (let o = 4; o <= 128; o *= 2) { const L = new Float32Array(o * o).map(r), f = o / N; for (let j = 0; j < N; j++) { const y = j * f, y0 = y | 0, ty = y - y0, wy = ty * ty * (3 - 2 * ty), A = y0 % o * o, B = (y0 + 1) % o * o; for (let i = 0; i < N; i++) { const x = i * f, x0 = x | 0, tx = x - x0, wx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % o; V[j * N + i] += am * ((L[A + x0] * (1 - wx) + L[A + x1] * wx) * (1 - wy) + (L[B + x0] * (1 - wx) + L[B + x1] * wx) * wy); } } am *= 0.52; }
    let a = 1e9, b = -1e9; for (const v of V) { if (v < a) a = v; if (v > b) b = v; } for (let i = 0; i < N * N; i++) { D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = (V[i] - a) / (b - a) * 255; D[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
  function iniciar(o) { E = o; const esc = o.esc;
    /* cúpula */
    const g = new THREE.SphereGeometry(1, 48, 24), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { arriba: { value: C(0x3d7cc9) }, hor: { value: C(0xbcd6ee) }, suelo: { value: C(0x6a7a8a) }, solDir: { value: new THREE.Vector3(0, 1, 0) }, solCol: { value: C(0xfff2cc) }, halo: { value: 1 }, disco: { value: 1 }, nT: { value: texNubes() }, nK: { value: 0 }, nUmb: { value: 0.6 }, nL: { value: C(0xffffff) }, nS: { value: C(0x9fb0c4) }, nD: { value: new THREE.Vector2(0, 0) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }',
      fragmentShader: `uniform vec3 arriba, hor, suelo, solDir, solCol, nL, nS; uniform float halo, disco, nK, nUmb; uniform sampler2D nT; uniform vec2 nD; varying vec3 vD;
        void main(){ float y = vD.y; vec3 c = y > 0.0 ? mix(hor, arriba, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(hor, suelo, clamp(-y * 4.0, 0.0, 1.0));
          float s = max(dot(normalize(vD), normalize(solDir)), 0.0); c += solCol * (pow(s, 8.0) * 0.35 + pow(s, 64.0) * 0.5) * halo;
          c = mix(c, vec3(1.0, 0.97, 0.88), smoothstep(0.9993, 0.9997, s) * disco);
          if (nK > 0.0 && y > 0.012) { vec2 u = vD.xz / (y + 0.16) * 0.15 + nD, k = solDir.xz * 0.012; float a = texture2D(nT, u).r, b = texture2D(nT, u * 3.7 + 0.31).r, d = a * 0.74 + b * 0.26, m = smoothstep(nUmb, nUmb + 0.13, d);
            float luz = clamp(0.62 + (d - texture2D(nT, u + k).r * 0.74 - b * 0.26) * 5.0 - (d - nUmb) * 0.9, 0.0, 1.0); m *= smoothstep(0.012, 0.13, y) * nK; c = mix(c, mix(nS, nL, luz), m); }
          gl_FragColor = vec4(c, 1.0); }` });
    cupula = new THREE.Mesh(g, m); cupula.scale.setScalar(52000); cupula.renderOrder = -100; cupula.frustumCulled = false; cupula.name = 'cielo (cúpula)'; cupula.userData.c5v = 'cielo'; esc.add(cupula);
    /* estrellas: 2.600, más en la franja de la Vía Láctea, de distinto brillo */
    { const N = 2600, P = new Float32Array(N * 3), Cc = new Float32Array(N * 3); let a = 3; const R = () => (a = (a * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) { let v; do { v = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < 0.01); v.normalize(); if (i % 3 === 0) { v.x *= 0.25; v.normalize(); } v.multiplyScalar(48000); P.set([v.x, v.y, v.z], i * 3);
        const b = 0.35 + Math.pow(R(), 3) * 0.65, t = R(); Cc.set([b * (t < 0.2 ? 1 : 0.85), b * 0.9, b * (t > 0.8 ? 1 : 0.85)], i * 3); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(P, 3)); gg.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
      estrellas = new THREE.Points(gg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false })); estrellas.renderOrder = -99; estrellas.frustumCulled = false; estrellas.name = 'estrellas'; estrellas.userData.c5v = 'cielo'; esc.add(estrellas); }
    /* luna: disco con su fase (la parte iluminada mira al sol) */
    luna = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { fase: { value: 0.5 }, op: { value: 1 }, tx: { value: (() => { const t = new THREE.TextureLoader().load('recursos/luna.jpg?v=1'); t.anisotropy = 4; return t; })() } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99998; }',
      fragmentShader: `uniform float fase, op; uniform sampler2D tx; varying vec2 vU;
        void main(){ float r = length(vU); if (r > 1.0) discard; vec3 c = texture2D(tx, vU * 0.5 * 0.98 + 0.5).rgb; c = mix(vec3(1.0, 0.99, 0.95), c, 0.35 + 0.65 * op); gl_FragColor = vec4(c, op * smoothstep(1.0, 0.95, r)); /* 29-dic P167 (Carlos: «que se viera siempre como iluminada con su dibujo más normal»): siempre llena y con su foto; antes, la parte en sombra salía como un punto negro */ }` }));
    luna.renderOrder = -98; luna.frustumCulled = false; luna.name = 'luna'; luna.userData.c5v = 'cielo'; esc.add(luna);
    poner({}); }
  function poner(o) { Object.assign(ajustes, o || {}); ultimaClave = ''; }
  function actualizarLuz() { if (!E) return; const hora = ajustes.hora == null ? hoyHora() : ajustes.hora, f = ajustes.fecha || new Date(), t = ajustes.tiempo || 'no';
    const clave = hora.toFixed(2) + '|' + f.toDateString() + '|' + t; if (clave === ultimaClave) return; ultimaClave = clave;
    const { el, az } = solEn(hora, f), eg = el * 180 / Math.PI, dia = Math.max(0, Math.min(1, (eg + 2) / 14)), crep = Math.max(0, Math.min(1, (eg + 10) / 10)), rojo = Math.max(0, 1 - Math.abs(eg - 1) / 9);
    let arriba = mezcla(mezcla(C(0x03060f), C(0x26355e), crep), C(0x3d7cc9), dia), hor = mezcla(mezcla(C(0x0b1222), C(0xe48a5a), crep), C(0xbcd6ee), dia);
    hor.lerp(C(0xf09a55), rojo * 0.65 * (1 - dia * 0.5));   /* amanecer y atardecer: horizonte naranja */
    const gris = t === 'si' ? 0.85 : t === 'niebla' ? 0.95 : t === 'nubes' ? 0.6 : 0;
    if (gris) { const g = (t === 'niebla' ? C(0xbfc3c7) : t === 'si' ? C(0x80878f) : C(0x9aa3ad)).multiplyScalar(0.12 + 0.88 * crep); arriba.lerp(g, gris); hor.lerp(g.clone().multiplyScalar(1.08), gris); }
    const U = cupula.material.uniforms, sd = dirDe(el, az); U.arriba.value.copy(arriba); U.hor.value.copy(hor); U.suelo.value.copy(hor.clone().multiplyScalar(0.6)); U.solDir.value.copy(sd);
    U.solCol.value.copy(mezcla(C(0xff7a2e), C(0xfff2cc), dia)); U.halo.value = (1 - gris) * Math.max(0, Math.min(1, (eg + 3) / 4)); U.disco.value = gris > 0.5 ? 0 : Math.max(0, Math.min(1, (eg + 1) / 2));
    /* nubes: blancas de día, encendidas al amanecer y al atardecer, casi negras de noche; con cielo de nubes, más; con lluvia o niebla ya está cubierto */
    U.nK.value = window.SIN_NUBES || t === 'si' || t === 'niebla' ? 0 : t === 'nubes' ? 0.8 : 0.9 * (0.25 + 0.75 * crep); U.nUmb.value = t === 'nubes' ? 0.42 : 0.55;
    U.nL.value.copy(mezcla(mezcla(C(0x1c2438), C(0xffb489), crep), C(0xffffff), dia)); U.nS.value.copy(mezcla(mezcla(C(0x0c111e), C(0x7a5f78), crep), C(0xaebccd), dia)); if (gris) { U.nL.value.lerp(C(0xc4cad1).multiplyScalar(0.12 + 0.88 * crep), 0.6); U.nS.value.lerp(C(0x7e868f).multiplyScalar(0.12 + 0.88 * crep), 0.6); }
    /* luces: sol (blanco de día, naranja al atardecer, nada de noche) y cielo (azul tenue de noche: luz de luna) */
    const fase = 0.5, luzLuna = 0.5 - 0.5 * Math.cos(fase * 2 * Math.PI);
    E.sol.position.copy(sd.clone().multiplyScalar(8000)); E.sol.color.copy(mezcla(C(0xffa060), C(0xfff6e8), dia)); E.sol.intensity = 1.7 * Math.max(0, Math.min(1, (eg + 1) / 8)) * (1 - gris * 0.75);
    E.hemi.color.copy(mezcla(C(0x34405c), C(0xcfe3f5), crep)); E.hemi.groundColor.copy(mezcla(C(0x15151a), C(0x5a5040), crep)); E.hemi.intensity = 0.24 + 0.12 * luzLuna + 0.68 * crep * (1 - gris * 0.25) + (gris ? 0.12 * crep : 0);
    /* 29-dic P184 (Carlos: «cielo rojo y hierba verde intenso, como a mediodía»): con el sol bajo, la luz que baña el suelo coge el tono del horizonte. Sube y baja poco a poco entre 10° y −8° de sol; el verde pierde
       viveza porque la luz trae menos verde y menos azul. MEJORA_GRAF.luz = 0: como antes */
    if (window.MEJORA_GRAF) { const MG = window.MEJORA_GRAF, at = MG.luz * Math.min(1, rojo * 1.25) * (1 - gris * 0.8), h0 = E.hemi.color.clone(), i0 = E.hemi.intensity;
      if (at > 0) { E.hemi.color.lerp(C(0xffa680), at * 0.72); E.hemi.groundColor.lerp(C(0x6b3f33), at * 0.6); E.hemi.intensity *= 1 - 0.03 * at; }
      const k = Math.min(1, E.sol.intensity / 1.2), q = (a, b) => 1 + ((b * E.hemi.intensity) / Math.max(1e-3, a * i0) - 1) * k; MG.tinte.value.setRGB(q(h0.r, E.hemi.color.r), q(h0.g, E.hemi.color.g), q(h0.b, E.hemi.color.b)); }
    if (E.esc.background && E.esc.background.isColor) E.esc.background.copy(hor); if (E.esc.fog) E.esc.fog.color.copy(hor);
    /* estrellas y luna: la luna sale por el este al ponerse el sol si está llena; su ángulo respecto al sol es la fase */
    estrellas.material.opacity = (1 - crep) * (gris ? 0.08 : 1) + (1 - dia) * crep * 0.15 * (gris ? 0 : 1);
    /* la luna va por donde iba el sol hace «fase × 24,8 h» (llena: sale al ponerse el sol; creciente: por la tarde al sur-oeste) */
    const f2 = new Date(+f + 182.6 * 864e5), vr = d => { const n = diaDelAnyo(d); return n > 88 && n < 300 ? 1 : 0; }, L = solEn(((hora - fase * 24.84 + vr(f2) - vr(f)) % 24 + 24) % 24, f2);   /* la luna llena va enfrente del sol: alta en invierno, baja en verano */ luna.userData.dir = dirDe(L.el, L.az); luna.material.uniforms.fase.value = fase; luna.material.uniforms.op.value = (gris > 0.5 ? 0.15 : 1) * (1 - dia * 0.75);
    C5aviso({ hora, eg: Math.round(eg), fase: Math.round(fase * 100) / 100, tiempo: t }); }
  const C5aviso = o => { if (window.C5) C5.cielo = o; };
  function paso(dt, camPos) { if (!E) return; actualizarLuz(); { const q = cupula.material.uniforms.nD.value; q.x = (q.x + (dt || 0) * 0.0004) % 1; q.y = (q.y + (dt || 0) * 0.00017) % 1; } const p = camPos || E.cam.position; cupula.position.copy(p); estrellas.position.copy(p);
    if (luna.userData.dir) { luna.position.copy(p).addScaledVector(luna.userData.dir, 46000); luna.scale.setScalar(46000 * 0.022 * 2); luna.lookAt(p); luna.visible = luna.userData.dir.y > -0.05; }
    /* lluvia: gotas alrededor de la cámara */
    const llueve = ajustes.tiempo === 'si';
    if (llueve && !lluvia) { const N = 2200, P = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 26, z = (Math.random() - 0.5) * 60; P.set([x, y, z, x + 0.04, y - 0.6, z], i * 6); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); lluvia = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb9c3ce, transparent: true, opacity: 0.45, fog: false, depthWrite: false })); lluvia.frustumCulled = false; lluvia.name = 'lluvia'; lluvia.userData.c5v = 'cielo'; E.esc.add(lluvia); }
    if (lluvia) { lluvia.visible = llueve; if (llueve) { const A = lluvia.geometry.getAttribute('position'), a = A.array, cae = 13 * Math.min(0.1, dt || 0.016); lluvia.position.set(p.x, p.y - 10, p.z);
        for (let i = 0; i < a.length; i += 6) { a[i + 1] -= cae; a[i + 4] -= cae; if (a[i + 4] < 0) { a[i + 1] += 26; a[i + 4] += 26; } } A.needsUpdate = true; } } }
  return { iniciar, poner, paso, solEn, faseLuna, ajustes: () => ajustes };
})();
