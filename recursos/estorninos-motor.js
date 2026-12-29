/* estorninos-motor.js · 29-dic (Carlos: «te puedo poner un reto? bandadas de estorninos al atardecer haciendo figuras en el aire»)
   Una bandada que se dobla, se estira, se parte en dos y se vuelve a juntar, con ondas oscuras que la recorren.
   Todo el movimiento lo calcula la tarjeta gráfica con una fórmula suave (cada pájaro tiene su sitio en la nube y la nube entera se deforma): una sola pieza de dibujo y casi nada de procesador.
   Cuándo: al atardecer (sol entre 8° sobre el horizonte y 9° por debajo, por la tarde), de octubre a marzo, sin lluvia ni niebla. ESTORNINOS.siempre = true la enseña a cualquier hora.
   Dónde: en el campo o a las afueras, a 220-420 m del ciclista, por delante y a un lado; si la dejas atrás, sale otra más adelante. */
window.ESTORNINOS = (function () {
  const N = 9000, API = { n: N, siempre: false, error: null };
  const VERT = `
    attribute vec4 semilla; attribute float azar; uniform float t; uniform float pasa; uniform vec3 forma; uniform float parte; uniform vec4 fa; uniform vec4 am; uniform vec3 ri; varying float vNiebla; varying float vSombra;
    mat2 gira(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    /* sitio de cada pájaro en el instante T: bola → tela estirada, retorcida y doblada por ondas lentas */
    vec3 sitio(vec3 p, float T){
      p += .16 * sin(p.yzx * 5.2 + T * vec3(.31, .43, .37));   /* zonas apretadas y claros */
      vec3 q = p * forma;
      float u = p.x + .35 * sin(T * .23 + p.z * 1.7);
      q.y += am.x * 26. * sin(u * 2.1 * ri.x + T * .47 + fa.x) + am.y * 13. * sin(p.z * 3.1 - T * .61 + u * 1.3 + fa.y);
      q.z += am.y * 24. * sin(u * 1.6 * ri.y - T * .39 + fa.z) + 9. * sin(p.y * 3.4 + T * .7 + fa.w);
      q.x += am.x * 17. * sin(p.y * 2.3 + T * .52 + fa.y) + 8. * sin(p.z * 4. - T * .83 + fa.x);
      q.yz = gira(u * 1.5 * am.z * sin(T * .17 + fa.w) + T * .11 * ri.z) * q.yz;                       /* se retuerce como una cinta */
      float cin = 1. - .62 * am.w * exp(-pow((u - .45 * sin(T * .29 + fa.z)) * 3.2, 2.)) * (.5 + .5 * sin(T * .21 + 1.));  q.yz *= cin;   /* cintura: reloj de arena */
      float lado = smoothstep(-.25, .25, u); q += parte * mix(vec3(-46., 9., -14.), vec3(46., -9., 14.), lado);             /* se parte en dos y se junta */
      q.xz = gira(T * .13 * ri.z + .5 * sin(T * .19 + fa.x)) * q.xz;
      q.y = q.y * .62;
      return q; }
    void main(){
      vec3 p = semilla.xyz; float T = t;
      vec3 a = sitio(p, T), b = sitio(p, T + .12); vec3 av = (b - a) / .12;
      a += vec3(sin(T * 1.9 + azar * 60.), sin(T * 2.3 + azar * 91.), cos(T * 1.7 + azar * 37.)) * .9;                       /* cada uno, un poco a su aire */
      vec3 f = normalize(av + vec3(.001, 0., 0.)), der = normalize(cross(f, vec3(0., 1., 0.)) + vec3(0., 0., .0001)), arr = cross(der, f);
      float onda = sin(dot(p, vec3(3.4, 1.8, 2.6)) - T * 2.6), alab = .9 * onda + .5 * sin(T * .8 + p.x * 4.);              /* ondas que la recorren: ladean y se ven más oscuras */
      vec3 d2 = der * cos(alab) + arr * sin(alab), a2 = arr * cos(alab) - der * sin(alab);
      float bate = sin(T * (52. + 9. * azar) + azar * 40.) * step(.12, fract(T * .55 + azar)), abre = abs(position.x);
      float lejos = clamp(length((modelViewMatrix * vec4(a, 1.)).xyz) / 105., 1., 4.2);   /* de lejos, algo mayores: a su tamaño real serían menos de un punto de pantalla */
      vec3 v = position * semilla.w * lejos; v.y += abre * bate * .75 * semilla.w * lejos; v.x *= 1. - .18 * abs(bate);
      vec3 w = a + d2 * v.x + a2 * v.y + f * v.z;
      vec4 mv = modelViewMatrix * vec4(w, 1.);
      vNiebla = clamp((-mv.z - 700.) / 1500., 0., 1.); vSombra = (.78 + .22 * onda) * pasa;
      gl_Position = projectionMatrix * mv; }`;
  const FRAG = `uniform vec3 color; uniform vec3 cielo; varying float vNiebla; varying float vSombra; void main(){ float a = vSombra * (1. - vNiebla); if (a < .02) discard; gl_FragColor = vec4(mix(color, cielo, vNiebla * .6), a);
    #include <colorspace_fragment>
  }`;
  const azarDe = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0, (s ^ (s >>> 13)) >>> 0) / 4294967296);
  function malla() {
    const g = new THREE.InstancedBufferGeometry();   /* cuerpo (rombo) y dos alas: 6 triángulos; medidas de un estornino (38 cm de punta a punta) */
    const P = [0, 0, .5, -.09, 0, 0, .09, 0, 0, 0, 0, -.5, .09, 0, 0, -.09, 0, 0,   .06, 0, .16, 1, 0, -.12, .06, 0, -.14, -.06, 0, .16, -.06, 0, -.14, -1, 0, -.12,   0, .08, .3, 0, 0, -.45, 0, -.09, .1];
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const S = new Float32Array(N * 4), A = new Float32Array(N), R = azarDe(20261229);
    for (let i = 0; i < N; i++) { let x, y, z, d; do { x = R() * 2 - 1; y = R() * 2 - 1; z = R() * 2 - 1; d = x * x + y * y + z * z; } while (d > 1); const k = 1; S.set([x * k, y * k, z * k, .19 * (.9 + R() * .25)], i * 4); A[i] = R(); }
    g.setAttribute('semilla', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('azar', new THREE.InstancedBufferAttribute(A, 1)); g.instanceCount = N; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 220);
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, pasa: { value: 0 }, parte: { value: 0 }, fa: { value: new THREE.Vector4(0, 0, 1.7, 0) }, am: { value: new THREE.Vector4(1, 1, 1, 1) }, ri: { value: new THREE.Vector3(1, 1, 1) }, forma: { value: new THREE.Vector3(62, 30, 30) }, color: { value: new THREE.Color(0x14110f) }, cielo: { value: new THREE.Color(0x6a4a50) } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const o = new THREE.Mesh(g, m); o.name = 'estorninos'; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; o.renderOrder = 5; return o; }
  /* ¿toca? sol bajo por la tarde, estación fría y tiempo seco */
  function toca() { if (API.siempre) return true; if (window.ESTORNINOS_NO || !window.CIELO) return false; const a = CIELO.ajustes(), d = a.fecha ? new Date(a.fecha) : new Date(), h = a.hora != null ? a.hora : new Date().getHours() + new Date().getMinutes() / 60, mes = d.getMonth();
    if (h < 13 || (mes > 2 && mes < 9)) return false; const ti = a.tiempo || 'no'; if (ti === 'si' || ti === 'niebla') return false; const el = CIELO.solEn(h, d).el * 180 / Math.PI; return el < 8 && el > -9; }
  let M = null, E = null, C = null, tA = 0, T = 0, tMira = 0, hay = false, lado = 1, vis = 0;
  function dondeYo() { const R = window.Rodar; if (R && R.pos && R.pos.x != null) return { x: R.pos.x, y: R.pos.y, r: R.rumbo || 0 }; const d = window.C5 && C5.dondeC5; return d ? { x: d[0], y: d[1], r: 0 } : null; }
  /* un sitio nuevo: 300 m por delante, a 30°-45° del rumbo, para que se vea sin mirar atrás */
  /* 29-dic (Carlos: «que los estorninos no sean siempre iguales en su vuelo»): cada bandada, con su carácter: momento de partida, tamaño, ritmo, cuánto se dobla, se retuerce, se estrecha o se parte, y hacia dónde gira.
     Y mientras vuela, su carácter va cambiando poco a poco hacia otro nuevo cada 25-50 s, así que no se repite */
  const az = (a, b) => a + Math.random() * (b - a);
  function nuevoCaracter() { return { am: [az(.5, 1.45), az(.45, 1.4), az(.3, 1.9), az(0, 1.25)], ri: [az(.65, 1.6), az(.6, 1.6)], largo: az(.62, 1.4), alto: az(.75, 1.35), fondo: az(.8, 1.3), ritmo: az(.78, 1.3), corte: az(.15, .95) }; }
  function estrena(U, g) { K = nuevoCaracter(); K2 = nuevoCaracter(); tK = az(12, 40); giro = Math.random() < .5 ? -1 : 1; T = az(0, 3000); f1 = az(0, 6.28); f2 = az(0, 6.28); f3 = az(0, 6.28); U.fa.value.set(az(0, 6.28), az(0, 6.28), az(0, 6.28), az(0, 6.28)); g.instanceCount = Math.round(az(.35, 1) * N); }
  let K = null, K2 = null, tK = 0, giro = 1, f1 = 0, f2 = 0, f3 = 0;
  const acerca = (a, b, k) => { for (const n in a) if (Array.isArray(a[n])) for (let i = 0; i < a[n].length; i++) a[n][i] += (b[n][i] - a[n][i]) * k; else a[n] += (b[n] - a[n]) * k; };
  /* lo que toca en cada instante (también para las pruebas) */
  function figura(U, g, dt) { if (!K) estrena(U, g); if ((tK -= dt) <= 0) { K2 = nuevoCaracter(); tK = az(25, 50); } acerca(K, K2, Math.min(1, dt * .07)); T += dt * K.ritmo; U.t.value = T; U.am.value.set(...K.am); U.ri.value.set(K.ri[0], K.ri[1], giro);
    const s = Math.sin(T * .071 + f1) * .5 + .5, k = Math.sin(T * .113 + f2) * .5 + .5; U.forma.value.set((38 + 44 * s) * K.largo, (17 + 15 * k) * K.alto, (32 - 14 * s) * K.fondo);   /* de bola a cinta larga y vuelta */
    const q = Math.sin(T * .083 + f3); U.parte.value = q > K.corte ? Math.pow((q - K.corte) / (1.001 - K.corte), 1.5) * Math.min(1, (1 - K.corte) * 2.2) : 0; }
  function coloca(p) { lado = -lado; const a = p.r + lado * (.45 + Math.random() * .3), d = 260 + Math.random() * 110, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; let z = 0; try { z = window.C5 && C5.sueloFino ? C5.sueloFino(x, y) : null; } catch (e) {} const zy = E.userData.zYo; C = { x, y, z: Math.max(z || -1e9, zy) + 78 + Math.random() * 18 }; }
  function paso() { requestAnimationFrame(paso); try { const v = window.v3; if (!v || !v.activo || !v.escena || !window.THREE) return; const t = performance.now(), dt = Math.min(.1, (t - tA) / 1000); tA = t;
      if (t - tMira > 1500) { tMira = t; hay = toca(); }
      if (!hay && vis <= 0) { if (M) M.visible = false; K = null; return; }
      if (!M) { M = malla(); E = v.escena; E.add(M); } const p = dondeYo(); if (!p) return; const cp = v.cam.getWorldPosition(new THREE.Vector3()); E.userData.zYo = cp.y - 2;
      if (!C) coloca(p); const dx = C.x - p.x, dy = C.y - p.y, d = Math.hypot(dx, dy), delante = dx * Math.cos(p.r) + dy * Math.sin(p.r), lejos = d > 620 || (delante < -120 && d > 200);
      vis = Math.max(0, Math.min(1, vis + (hay && !lejos ? dt / 4 : -dt / 2.5))); if (vis <= 0 && lejos) { C = null; K = null; return; }   /* la siguiente, distinta */
      const U = M.material.uniforms; figura(U, M.geometry, dt); U.pasa.value = vis;
      if (v.escena.fog) U.cielo.value.copy(v.escena.fog.color);
      M.visible = true; M.position.set(C.x + 55 * Math.sin(T * .09 + f2), C.z + 14 * Math.sin(T * .16 + f1), -(C.y + 45 * Math.cos(T * .071 + f3))); API.en = { d: Math.round(d), vis: +vis.toFixed(2) };
    } catch (e) { API.error = String(e && e.stack || e).slice(0, 300); } }
  requestAnimationFrame(paso);
  API.malla = malla; API.figura = (U, g, dt) => figura(U, g, dt); API.otra = () => { K = null; C = null; vis = 0; }; API.toca = toca; return API;
})();
