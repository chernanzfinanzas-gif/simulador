/* Decorado de los tramos (rutas de ida) · 9-dic-2026
   Carlos: «acabar con el mapa y el simulador… falta la gente, vallas y decoración, salida y meta de tramos».
   Copiado del simulador viejo (v142 arco de meta con el logo KhB; v230 pancartas de último km, 500 y 200 m y premio de montaña; v279 gente de pie mirando la carretera):
   - salida: línea de cuadros y arco azul «SALIDA» con el logo; vallas los primeros 40 m y público junto a ellas;
   - meta: arco «META» (y «PREMIO DE MONTAÑA» si el tramo sube más de 150 m), línea de cuadros, carteles de 1 km (con el triángulo rojo), 500 y 200 m;
   - vallas a los dos lados los últimos 300 m y público de pie detrás, mirando a la carretera.
   Todo va en un grupo propio que se quita al salir del tramo (Esc) o al empezar otro. */
(function () {
  let G = null;
  const TEX = {};
  function lienzo(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function texCuadros() { return TEX.cuadros || (TEX.cuadros = lienzo(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; g.fillRect(i * 16, j * 16, 16, 16); } })); }
  function texPancarta(txt, sub) { const k = 'p' + txt + '|' + (sub || ''); return TEX[k] || (TEX[k] = lienzo(1024, 160, (g, w, h) => { g.fillStyle = '#111418'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2c6fb7'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
      g.fillStyle = '#fff'; g.font = 'bold 96px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, sub ? 62 : h / 2 + 4);
      if (sub) { g.fillStyle = '#f2c230'; g.font = 'bold 42px Arial'; g.fillText(sub, w / 2, 128); }
      g.fillStyle = '#2c6fb7'; g.font = 'bold 44px Arial'; g.fillText('KhB', 70, h / 2 + 2); g.fillText('KhB', w - 70, h / 2 + 2); })); }
  function texLogo() { if (TEX.logo !== undefined) return TEX.logo; TEX.logo = null; const src = window.RECURSOS_SIM && RECURSOS_SIM.logoKhB; if (!src) return null;
    const im = new Image(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; im.onload = () => { t.needsUpdate = true; }; im.src = src; TEX.logo = t; return t; }
  function texCartel(txt, fondo, letra) { const k = 'c' + txt + fondo; return TEX[k] || (TEX[k] = lienzo(256, 128, (g, w, h) => { g.fillStyle = fondo; g.fillRect(0, 0, w, h); g.strokeStyle = letra; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = letra; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3); })); }
  function texValla() { return TEX.valla || (TEX.valla = lienzo(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#c9ced4'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 8, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); for (let x = 12; x < w - 6; x += 10) g.fillRect(x, 0, 3, h - 6); })); }

  /* 9-dic tarde (Carlos: «pintadas en la carretera y vallas con publicidad, con más profusión en ciclocross y critérium; metas volantes y premios de montaña con pancarta»).
     Patrocinadores inventados (comercios de pueblo y los nuestros), pintadas de ánimo y la cinta del ciclocross */
  const PATROS = [['Ciclos KhB', '#2c6fb7', '#ffffff'], ['Menú Semanal', '#2e8b57', '#ffffff'], ['Panadería El Otero', '#f2c230', '#5a3a12'], ['Seguros La Meseta', '#1f3f73', '#f2c230'], ['Talleres Mendoza', '#d23b3b', '#ffffff'],
    ['Aguas de la Sierra', '#1d9bb5', '#ffffff'], ['Embutidos Henares', '#7a1f24', '#f4e4c4'], ['Quesos Ventosilla', '#f4e4c4', '#7a4a1a'], ['Muebles Alcuneza', '#333a44', '#e07b2a'], ['Café Somosierra', '#3b2418', '#f2c230']];
  function texAnuncio(i) { const k = 'an' + i; return TEX[k] || (TEX[k] = (() => { const t_ = lienzo(1024, 400, (g, w, h) => { const [t, f, l] = PATROS[i % PATROS.length]; g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = l; g.fillRect(0, h - 44, w, 12);
      let fs = 150; g.font = 'bold ' + fs + 'px Arial'; while (g.measureText(t).width > w - 140 && fs > 50) { fs -= 6; g.font = 'bold ' + fs + 'px Arial'; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 - 14); }); t_.anisotropy = 8; return t_; })()); }   /* 12-dic (Carlos: «las pancartas no se ven bien»): el doble de resolución, más margen para que el marco no tape el texto y bien nítida en ángulo */
  function texPintada(txt) { const k = 'pi' + txt; return TEX[k] || (TEX[k] = lienzo(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); let fs = 104; g.font = 'bold ' + fs + 'px Impact, Arial Black, Arial'; while (g.measureText(txt).width > w - 24 && fs > 40) { fs -= 4; g.font = 'bold ' + fs + 'px Impact, Arial Black, Arial'; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = txt === 'KhB' ? '#f2c230' : 'rgba(245,245,240,0.92)'; g.fillText(txt, w / 2, h / 2 + 4); })); }
  function texCinta() { return TEX.cinta || (TEX.cinta = lienzo(64, 8, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#d2232a'; g.fillRect(i * 16, 0, 16, h); } })); }

  /* posición en el tramo a s metros (trazo con P [x,y,z…], S distancias acumuladas, L largo) */
  function en(T, s) { const S = T.S, P = T.P; s = Math.max(0, Math.min(T.L, s)); let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const f = (s - S[lo]) / ((S[hi] - S[lo]) || 1), a = P[lo], b = P[hi]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return { x: a[0] + dx * f, y: a[1] + dy * f, z: a[2] + (b[2] - a[2]) * f, tx: dx / l, ty: dy / l }; }
  const ancho = p => { try { const c = window.C5 && C5.carreteraCerca && C5.carreteraCerca(p.x, p.y); if (c && c.w >= 1.5 && c.w < 8 && c.d < c.w + 2) return c.w; } catch (e) {} return 3; };
  /* 21-dic noche (Carlos, Sigüenza-Medinaceli, km 0,2: «hay gente que está flotando en el aire y las vallas»): en los pasos sobre una hondonada, al lado del asfalto no hay suelo a su altura.
     Regla general: público y vallas solo donde el suelo está entre 1 m por debajo y 1,5 m por encima de la carretera (sin suelo cargado todavía, se ponen y se repasan luego) */
  const pisa = (x, y, z) => { try { const h = window.C5 && C5.sueloVis ? C5.sueloVis(x, y) : null; if (h == null || !isFinite(h)) return true; return h - z > -1 && h - z < 1.5; } catch (e) { return true; } };
  const suelo = (x, y, z) => { try { const h = window.C5 && C5.sueloVis && C5.sueloVis(x, y); if (h != null && Math.abs(h - z) < 6) return h; } catch (e) {} return z; };
  const V = (x, y, z) => new THREE.Vector3(x, z, -y);

  function arco(T, s, txt, sub) { const p = en(T, s), w = ancho(p) + 0.9, g = new THREE.Group(), azul = new THREE.MeshLambertMaterial({ color: 0x2c6fb7 });
    for (const sg of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.8, 0.55), azul); c.position.set(0, 2.9, sg * w); c.castShadow = true; g.add(c); }
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.3, 2 * w + 0.6), [new THREE.MeshLambertMaterial({ map: texPancarta(txt, sub) }), new THREE.MeshLambertMaterial({ map: texPancarta(txt, sub) }), azul, azul, azul, azul]);
    pb.position.set(0, 5.4, 0); pb.castShadow = true; g.add(pb);
    const lg = texLogo(); if (lg) for (const sg of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: lg, transparent: true, side: THREE.DoubleSide })); m.position.set(sg * 0.2, 4.1, 0); m.rotation.y = sg > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(m); }
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2 * w - 0.6), new THREE.MeshLambertMaterial({ map: texCuadros(), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -8 })); ln.rotation.x = -Math.PI / 2; ln.position.set(0, 0.05, 0); g.add(ln);
    g.position.copy(V(p.x, p.y, p.z)); g.rotation.y = Math.atan2(p.ty, p.tx); G.add(g); }

  function cartel(T, s, txt, fondo, letra, triangulo) { const p = en(T, s), w = ancho(p) + 1.4, x = p.x + p.ty * w, y = p.y - p.tx * w, z = suelo(x, y, p.z), g = new THREE.Group();
    const po = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), new THREE.MeshLambertMaterial({ color: 0x8b9096 })); po.position.y = 1.3; g.add(po);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshLambertMaterial({ map: texCartel(txt, fondo, letra), side: THREE.DoubleSide })); pl.position.y = 2.3; pl.rotation.y = -Math.PI / 2; g.add(pl);
    g.position.copy(V(x, y, z)); g.rotation.y = Math.atan2(p.ty, p.tx); G.add(g);
    if (triangulo) { const p2 = en(T, s), w2 = ancho(p2) + 0.9, t = new THREE.Group(), rojo = new THREE.MeshLambertMaterial({ color: 0xd2232a, side: THREE.DoubleSide });   /* el triángulo rojo del último km, colgado sobre la carretera */
      for (const sg of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.4, 6), new THREE.MeshLambertMaterial({ color: 0x8b9096 })); c.position.set(0, 2.7, sg * w2); t.add(c); }
      const cu = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2 * w2), new THREE.MeshLambertMaterial({ color: 0x8b9096 })); cu.position.y = 5.3; t.add(cu);
      const tri = new THREE.Shape(); tri.moveTo(-1, 0); tri.lineTo(1, 0); tri.lineTo(0, -1.3); const tm = new THREE.Mesh(new THREE.ShapeGeometry(tri), rojo); tm.position.set(0, 5.25, 0); tm.rotation.y = Math.PI / 2; t.add(tm);
      t.position.copy(V(p2.x, p2.y, p2.z)); t.rotation.y = Math.atan2(p2.ty, p2.tx); G.add(t); } }

  /* 9-dic tarde (Carlos: «en los puertos podría haber un cartel con lo que queda hasta llegar al alto»): cada km de la subida, el cartel del puerto: nombre, km a la cima y pendiente media del km siguiente */
  function texKmPuerto(nom, km, pct) { const k = 'kp' + nom + km + pct; return TEX[k] || (TEX[k] = lienzo(256, 320, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f4fa8'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#1f4fa8'; g.fillRect(5, 5, w - 10, 70); g.fillStyle = '#fff'; let f = 34; g.font = 'bold ' + f + 'px Arial'; while (g.measureText(nom).width > w - 24 && f > 16) { f -= 2; g.font = 'bold ' + f + 'px Arial'; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nom, w / 2, 42);
      g.fillStyle = '#111'; g.font = 'bold 30px Arial'; g.fillText('CIMA A', w / 2, 112); g.font = 'bold 84px Arial'; g.fillText(km + ' km', w / 2, 178);
      g.fillStyle = pct >= 9 ? '#b3141b' : pct >= 6 ? '#d06a12' : pct >= 3 ? '#2c6fb7' : '#2e8b57'; g.fillRect(30, 230, w - 60, 66); g.fillStyle = '#fff'; g.font = 'bold 48px Arial'; g.fillText(String(pct).replace('.', ',') + ' %', w / 2, 265); })); }
  function cartelPuerto(T, s, nom, km, pct) { const p = en(T, s), w = ancho(p) + 1.4, x = p.x + p.ty * w, y = p.y - p.tx * w, z = suelo(x, y, p.z), g = new THREE.Group();
    const po = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), new THREE.MeshLambertMaterial({ color: 0x8b9096 })); po.position.y = 1.1; g.add(po);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshLambertMaterial({ map: texKmPuerto(nom, km, pct), side: THREE.DoubleSide })); pl.position.y = 2.6; pl.rotation.y = -Math.PI / 2; g.add(pl);
    g.position.copy(V(x, y, z)); g.rotation.y = Math.atan2(p.ty, p.tx); G.add(g); }
  function nombreCima(T, s) { const p = en(T, s); let m = null, dm = 600; try { for (const o of (window.C5 && C5.guia) || []) { if (o.t !== 'puerto' && o.t !== 'collado') continue; const d = Math.hypot(o.xy[0] - p.x, o.xy[1] - p.y); if (d < dm) { dm = d; m = o.n; } } } catch (e) {} return m; }

  /* vallas y público entre s0 y s1 */
  /* 11-dic (Carlos: «caos al salir: vallas por delante, los coches atraviesan personas y vallas y los ciclistas también»): en los bucles el final llega por otra calle y sus vallas
     caían cruzadas sobre la carretera de salida. Valla o persona que cae sobre el asfalto de cualquier calle, no se pone */
  const enAsfalto = (x, y) => { try { const c = window.C5 && C5.carreteraCerca && C5.carreteraCerca(x, y); return !!(c && c.sup !== 2 && c.sup !== 4 && c.sup !== 5 && c.d < c.w + 0.3); } catch (e) { return false; } };
  /* 2-ene-2027 P226 (Carlos: «el montaje en salida y meta puede reducirse. Incluso reducir el vallado al 50% o más»): la mitad de público, y vallas seguidas sólo junto a la meta y la salida; en el resto, tramos de 30 m cada 75.
     TRAMO.VALLADO: 'curvas' (así, elegido por Carlos el 2-ene: junto a salida y meta, y en las curvas), 'tramos' (30 m cada 75), 'meta' (sólo salida y meta), 'todo' (como antes). TRAMO.PUBLICO = 1: el público de antes */
  function conValla(T, s, meta) { const m = TRAMO.VALLADO || 'curvas'; if (m === 'todo' || T.L - s < 150 || s < 40 || (meta != null && Math.abs(s - meta) < 40)) return true; if (m === 'meta') return false; if (m === 'curvas') { const a = en(T, s - 18), b = en(T, s + 18); return a.tx * b.tx + a.ty * b.ty < .91; } return s % 75 < 30; }
  function vallasYPublico(T, s0, s1, dens, rnd, V2, P2, meta) { dens *= TRAMO.PUBLICO || .5;
    for (let s = s0; s < s1; s += 2.4) { const p = en(T, s + 1.2), w = ancho(p) + 0.45;
      for (const sg of [-1, 1]) { const x = p.x + p.ty * w * sg, y = p.y - p.tx * w * sg; if (enAsfalto(x, y) || enAsfalto(x + p.tx * 1.1, y + p.ty * 1.1) || enAsfalto(x - p.tx * 1.1, y - p.ty * 1.1)) continue; if (!pisa(x, y, p.z) || !pisa(x + p.tx * 1.1, y + p.ty * 1.1, p.z) || !pisa(x - p.tx * 1.1, y - p.ty * 1.1, p.z)) { TRAMO.sinSuelo = (TRAMO.sinSuelo || 0) + 1; continue; } if (conValla(T, s, meta)) V2.push([x, y, suelo(x, y, p.z), Math.atan2(p.ty, p.tx)]);
        const n = Math.floor(dens * 2.4 + rnd()); for (let k = 0; k < n; k++) { const o = 0.9 + rnd() * 1.4, a = (rnd() - 0.5) * 2.2, xx = p.x + p.ty * (w + o) * sg + p.tx * a, yy = p.y - p.tx * (w + o) * sg + p.ty * a;
          if (enAsfalto(xx, yy)) continue; if (!pisa(xx, yy, p.z)) { TRAMO.sinSuelo = (TRAMO.sinSuelo || 0) + 1; continue; } const gi = (rnd() - 0.5) * 0.6, dx0 = -p.ty * sg, dy0 = p.tx * sg; P2.push([xx, yy, suelo(xx, yy, p.z), Math.atan2(p.tx * sg, -p.ty * sg) + gi, 1.58 + rnd() * 0.3, rnd(), dx0 * Math.cos(gi) - dy0 * Math.sin(gi), dx0 * Math.sin(gi) + dy0 * Math.cos(gi), p.z]); } } } }

  const ROPA = [0xd23b3b, 0x2c6fb7, 0xf2c230, 0x2e8b57, 0xeeeeee, 0x333a44, 0xe07b2a, 0x7a4fb0, 0x1d9bb5, 0xb52c63];
  const PIEL = [0xf1c8a6, 0xe0ac86, 0xc68c64, 0x9c6b48];
  function ponerVallas(V2) { if (!V2.length) return; const geo = new THREE.PlaneGeometry(2.3, 1.05), m = new THREE.MeshLambertMaterial({ map: texValla(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, m, V2.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1);
    V2.forEach((v, i) => { e.set(0, v[3], 0); q.setFromEuler(e); M.compose(V(v[0], v[1], v[2] + 0.55), q, sc); im.setMatrixAt(i, M); }); im.userData.recMax = 450; im.castShadow = true; G.add(im);
    const pata = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.04, 0.5), new THREE.MeshLambertMaterial({ color: 0x9aa0a6 }), V2.length * 2);   /* pies de la valla */
    V2.forEach((v, i) => { for (const k of [0, 1]) { e.set(0, v[3], 0); q.setFromEuler(e); const off = (k ? 1.05 : -1.05); M.compose(V(v[0] + Math.cos(v[3]) * off, v[1] + Math.sin(v[3]) * off, v[2] + 0.02), q, sc); pata.setMatrixAt(i * 2 + k, M); } }); pata.userData.recMax = 90; G.add(pata);
    /* publicidad colgada en las vallas (v[4] = fracción con anuncio): una malla por patrocinador */
    const porA = new Map(); V2.forEach((v, i) => { if (!(v[4] > 0) || ((i * 2654435761 >>> 0) % 1000) / 1000 > v[4]) return; const a = Math.floor(i / 3) % PATROS.length; if (!porA.has(a)) porA.set(a, []); porA.get(a).push(v); });
    const geoA = new THREE.PlaneGeometry(2.25, 0.82); for (const [a, L] of porA) { const ma = new THREE.MeshLambertMaterial({ map: texAnuncio(a), side: THREE.FrontSide }), ia = new THREE.InstancedMesh(geoA, ma, L.length * 2), Tf = new THREE.Matrix4().makeTranslation(0, 0, 0.012), Tb = new THREE.Matrix4().makeRotationY(Math.PI).premultiply(new THREE.Matrix4().makeTranslation(0, 0, -0.012));
      L.forEach((v, i) => { e.set(0, v[3], 0); q.setFromEuler(e); M.compose(V(v[0], v[1], v[2] + 0.55), q, sc); const M2 = M.clone(); ia.setMatrixAt(i * 2, M.multiply(Tf)); ia.setMatrixAt(i * 2 + 1, M2.multiply(Tb)); }); ia.userData.recMax = 400; G.add(ia); } }   /* 12-dic (Carlos: «las pancartas no se ven bien», «uneM» al revés): una cara por lado, las dos se leen bien (antes una sola lámina, del revés por detrás) */
  function ponerPublico(P2) { if (!P2.length) return; const n = P2.length, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    const cuerpo = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.17, 0.68, 8), new THREE.MeshLambertMaterial(), n),
      piernas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.11, 0.82, 8), new THREE.MeshLambertMaterial(), n),
      cabeza = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshLambertMaterial(), n),
      brazos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.6, 0.62), new THREE.MeshLambertMaterial(), n);
    P2.forEach((p, i) => { const h = p[4], k = h / 1.7, r = p[5]; e.set(0, p[3], 0); q.setFromEuler(e); const sc = new THREE.Vector3(k, k, k);
      M.compose(V(p[0], p[1], p[2] + 0.41 * k), q, sc); piernas.setMatrixAt(i, M); piernas.setColorAt(i, c.setHex([0x2a3240, 0x4a5568, 0x1f2a44, 0x6b5a45][Math.floor(r * 4) % 4]));
      M.compose(V(p[0], p[1], p[2] + 1.16 * k), q, sc); cuerpo.setMatrixAt(i, M); const ropa = ROPA[Math.floor(r * 997) % ROPA.length]; cuerpo.setColorAt(i, c.setHex(ropa));
      M.compose(V(p[0], p[1], p[2] + 1.12 * k), q, sc); brazos.setMatrixAt(i, M); brazos.setColorAt(i, c.setHex(ropa));
      M.compose(V(p[0], p[1], p[2] + 1.62 * k), q, sc); cabeza.setMatrixAt(i, M); cabeza.setColorAt(i, c.setHex(PIEL[Math.floor(r * 31) % PIEL.length])); });
    for (const m of [cuerpo, piernas, cabeza, brazos]) { m.castShadow = true; m.instanceColor.needsUpdate = true; G.add(m); } }

  /* cinta del ciclocross: estacas cada 4 m y cinta roja y blanca a 0,9 m, a los dos lados */
  /* 10-dic (Carlos: «las cintas del ciclocross de Prádena están dentro de la carretera… y las vallas por delante de la cinta»): medio ancho de la calzada en cada punto */
  const medioAncho = p => ancho(p);
  /* 10-dic (Carlos: «las cintas son un desastre, se cruzan en la carretera, en las curvas se separan, se meten en el recorrido»):
     una cinta CONTINUA a cada lado que sigue la pista (no tramos rectos de 4 m), con el ancho suavizado, y que se corta donde quedaría
     a menos de su distancia de cualquier trozo del recorrido (curvas cerradas por dentro y tramos del circuito que pasan cerca) */
  function lejosDePista(T, Q, x, y, minimo) { for (const q of Q) { const dx = q[0] - x, dy = q[1] - y; if (dx * dx + dy * dy < (q[2] + minimo) * (q[2] + minimo)) return false; } return true; }
  function muestrasPista(T) { if (T._Q) return T._Q; const Q = []; for (let s = 0; s <= T.L; s += 2) { const p = en(T, s); Q.push([p.x, p.y, medioAncho(p)]); } return (T._Q = Q); }
  function cintaCX(T, s0, s1, fuera) { const Q = muestrasPista(T), paso = 2, N = Math.floor((s1 - s0) / paso) + 1, W = [];
    for (let k = 0; k < N; k++) W.push(medioAncho(en(T, s0 + k * paso)));
    const Ws = W.map((_, k) => { const v = W.slice(Math.max(0, k - 6), k + 7).sort((a, b) => a - b); return v[v.length >> 1]; });   /* mediana: sin saltos de ancho */
    const tex = texCinta().clone(); tex.wrapS = THREE.RepeatWrapping; tex.needsUpdate = true; const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }), E = [];
    for (const sg of [-1, 1]) { let pos = [], uv = [], idx = [], ant = null, u = 0;
      const cortar = () => { if (idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, mat)); } pos = []; uv = []; idx = []; ant = null; };
      for (let k = 0; k < N; k++) { const s = s0 + k * paso, p = en(T, s), w = Ws[k] + fuera, x = p.x + p.ty * w * sg, y = p.y - p.tx * w * sg;
        if (!lejosDePista(T, Q, x, y, fuera - 0.25)) { cortar(); continue; }
        const z = suelo(x, y, p.z); if (ant && Math.hypot(x - ant[0], y - ant[1]) > 4) cortar();
        u += ant ? Math.hypot(x - ant[0], y - ant[1]) / 4 : 0; const v0 = V(x, y, z + 0.86), v1 = V(x, y, z + 0.94), n = pos.length / 3;
        pos.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z); uv.push(u, 0, u, 1); if (ant) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); ant = [x, y];
        if (k % 2 === 0) E.push([x, y, z]); }
      cortar(); }
    if (!E.length) return; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
    const est = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 1.0, 0.04), new THREE.MeshLambertMaterial({ color: 0xd8d2c4 }), E.length);
    E.forEach((v, i) => { M.compose(V(v[0], v[1], v[2] + 0.5), q, sc); est.setMatrixAt(i, M); }); est.userData.recMax = 250; G.add(est); }
  /* pintadas en el asfalto, tumbadas y leíbles por quien llega */
  function pintada(T, s, txt, lat) { const p = en(T, s), m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshLambertMaterial({ map: texPintada(txt), transparent: true, alphaTest: 0.3, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -6 }));
    /* 9-dic noche (Carlos: «los carteles han de encajar en la carretera»): del tamaño de la calzada que hay ahí, dentro de las líneas blancas (0,5 m de margen) */
    let medio = 3.4; try { const cc = C5.carreteraCerca(p.x, p.y); if (cc && cc.w) medio = cc.w > 5 ? cc.w / 2 : cc.w; } catch (e) {}
    const ancho = Math.max(1.6, Math.min(6.2, 2 * medio - 1.0)), sc = ancho / 6.2, tope = Math.max(0, medio - 0.5 - ancho / 2); lat = Math.max(-tope, Math.min(tope, lat || 0));
    m.rotation.x = -Math.PI / 2; m.scale.set(sc, sc, 1); const g = new THREE.Group(); g.add(m); g.position.copy(V(p.x + p.ty * lat, p.y - p.tx * lat, p.z + 0.04)); g.rotation.y = Math.atan2(-p.tx, p.ty); G.add(g); }
  /* perfil del tramo cada 50 m: puertos (subida > 100 m, cima con bajada de 40 m o el final) y llanos para las metas volantes */
  function perfil(T) { const Z = []; for (let s = 0; s <= T.L; s += 50) Z.push([s, en(T, s).z]); const cimas = []; let min = Z[0], max = Z[0];
    for (const q of Z) { if (q[1] > max[1]) max = q; if (q[1] < min[1]) { min = q; max = q; } if (max[1] - min[1] >= 100 && max[1] - q[1] >= 40) { cimas.push({ s: max[0], sube: max[1] - min[1], desde: min[0] }); min = q; max = q; } }
    if (max[1] - min[1] >= 100) cimas.push({ s: max[0], sube: max[1] - min[1], desde: min[0] }); return { Z, cimas }; }

  function quitar() { if (!G) return; G.parent && G.parent.remove(G); G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); G = null; }
  function montar(T, nombre, tipo) { quitar(); tipo = tipo || 'ruta'; try { if (!T || !T.P || T.L < 200 || !window.v3) return; G = new THREE.Group(); G.name = 'tramo: salida y meta'; let semilla = 12345; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
      const sube = T.P[T.P.length - 1][2] - T.P[0][2], V2 = [], P2 = [], PUNTOS = [], conAnuncio = (a, b, f) => { for (let i = a; i < b; i++) V2[i][4] = f; };
      const quien = (() => { try { return (window.CICLISTA && CICLISTA.usuario && CICLISTA.usuario()) || 'Carlos'; } catch (e) { return 'Carlos'; } })().toUpperCase();
      const FRASES = ['VAMOS ' + quien, 'VAMOS ' + quien, 'KhB', 'A TOPE', 'AÚPA', '¡VENGA!', 'NO TE RINDAS', 'ALLEZ ' + quien, 'ÁNIMO', 'PEDALEA'];
      if (tipo === 'ruta') { const F = T.L > 2500 ? T.L - (window.META_FIN != null ? +window.META_FIN : 60) : T.L - 2;   /* 22-dic: la línea de meta, con sitio para parar detrás */
        arco(T, 8, 'SALIDA'); arco(T, F, 'META', sube > 150 ? 'PREMIO DE MONTAÑA' : null);
        if (T.L > 1300) cartel(T, F - 1000, '1 km', '#ffffff', '#b3141b', true); if (T.L > 700) cartel(T, F - 500, '500 m', '#ffffff', '#b3141b'); if (T.L > 400) cartel(T, F - 200, '200 m', '#ffffff', '#b3141b');
        let n0 = V2.length; vallasYPublico(T, Math.max(0, T.L - 300), T.L + 15, 0.55, rnd, V2, P2); vallasYPublico(T, 0, 40, 0.45, rnd, V2, P2); conAnuncio(n0, V2.length, 0.55);
        if (T.L > 1500) vallasYPublico(T, F - 1000 - 30, F - 1000 + 30, 0.25, rnd, [], P2);   /* un corrillo bajo el triángulo del último km */
        /* premios de montaña en cada cima de más de 100 m (no la de la meta, que ya tiene arco) y metas volantes en llano */
        const PF = perfil(T); for (const c of PF.cimas) { const cat = c.sube >= 600 ? '1ª' : c.sube >= 350 ? '2ª' : c.sube >= 200 ? '3ª' : '4ª'; PUNTOS.push({ tipo: 'montaña', s: c.s, cat, sube: Math.round(c.sube) });
          if (c.s > T.L - 300) { if (c.s - c.desde > 1500) { const nom = nombreCima(T, c.s) || 'PUERTO'; for (let km = Math.floor((c.s - c.desde) / 1000); km >= 1; km--) { const sk = c.s - km * 1000; if (sk < 50) continue; const pct = Math.round((en(T, Math.min(T.L, sk + 1000)).z - en(T, sk).z) / 10 * 10) / 10; cartelPuerto(T, sk, nom, km, Math.max(0, pct)); } } continue; }
          arco(T, c.s, 'PREMIO DE MONTAÑA', cat + ' categoría'); if (c.s - c.desde > 1300) cartel(T, c.s - 1000, 'GPM 1 km', '#ffffff', '#b3141b');
          n0 = V2.length; vallasYPublico(T, c.s - 80, c.s + 20, 0.5, rnd, V2, P2, c.s); conAnuncio(n0, V2.length, 0.5); vallasYPublico(T, c.s - 600, c.s - 80, 0.12, rnd, [], P2);
          for (let s = Math.max(c.desde, c.s - 1500); s < c.s - 20; s += 60) if (rnd() < 0.45) pintada(T, s, FRASES[Math.floor(rnd() * FRASES.length)], (rnd() - 0.5) * 2);
          if (c.s - c.desde > 1500) { const nom = nombreCima(T, c.s) || 'PUERTO'; for (let km = Math.floor((c.s - c.desde) / 1000); km >= 1; km--) { const sk = c.s - km * 1000; if (sk < 50) continue; const pct = Math.round((en(T, Math.min(T.L, sk + 1000)).z - en(T, sk).z) / 10 * 10) / 10; cartelPuerto(T, sk, nom, km, Math.max(0, pct)); } } }
        const llano = s0 => { let best = null; for (let s = Math.max(500, s0 - 1500); s < Math.min(T.L - 1500, s0 + 1500); s += 50) { const a = en(T, s - 100).z, b = en(T, s + 100).z, g = Math.abs(b - a) / 200; if (g < 0.02 && (!best || Math.abs(s - s0) < Math.abs(best - s0))) best = s; } return best; };
        for (const f of T.L > 40000 ? [0.4, 0.72] : T.L > 15000 ? [0.5] : []) { const sv = llano(T.L * f); if (sv == null || PUNTOS.some(p => Math.abs(p.s - sv) < 1500)) continue; PUNTOS.push({ tipo: 'volante', s: sv });
          arco(T, sv, 'META VOLANTE', 'SPRINT'); cartel(T, sv - 500, 'Sprint 500 m', '#ffffff', '#1f6f3a'); n0 = V2.length; vallasYPublico(T, sv - 60, sv + 30, 0.45, rnd, V2, P2, sv); conAnuncio(n0, V2.length, 0.7); }
        /* pintadas sueltas en las subidas (pendiente > 4 % en 200 m), alguna en llano */
        for (let s = 300; s < T.L - 300; s += 120) { const g = (en(T, s + 100).z - en(T, s - 100).z) / 200; if ((g > 0.04 && rnd() < 0.35) || rnd() < 0.03) pintada(T, s, FRASES[Math.floor(rnd() * FRASES.length)], (rnd() - 0.5) * 2); }
      } else {
        /* circuitos: arco de salida y meta; critérium con vallas en toda la vuelta (casi todas con anuncio); ciclocross con cinta, pancartas sueltas y corrillos */
        arco(T, 3, 'META', 'SALIDA'); const cx = tipo === 'cx';
        if (!cx) { let n0 = V2.length; vallasYPublico(T, 0, T.L, 0.12, rnd, V2, P2); conAnuncio(n0, V2.length, 0.75); vallasYPublico(T, T.L - 250, T.L, 0.5, rnd, [], P2); vallasYPublico(T, 0, 60, 0.5, rnd, [], P2);
          for (let s = T.L - 400; s < T.L - 30; s += 50) if (rnd() < 0.5) pintada(T, s, FRASES[Math.floor(rnd() * FRASES.length)], (rnd() - 0.5) * 3); }
        else { cintaCX(T, 0, T.L, 0.9); for (let s = 20; s < T.L - 10; s += 22) if (rnd() < 0.45) { const p = en(T, s), sg = rnd() < 0.5 ? 1 : -1, wv = medioAncho(p) + 0.4, x = p.x + p.ty * wv * sg, y = p.y - p.tx * wv * sg; if (!lejosDePista(T, muestrasPista(T), x, y, 0.2)) continue; V2.push([x, y, suelo(x, y, p.z), Math.atan2(p.ty, p.tx), 1]); }
          for (let s = 0; s < T.L; s += 90) if (rnd() < 0.5) vallasYPublico(T, s, s + 14, 0.6, rnd, [], P2); vallasYPublico(T, T.L - 80, T.L, 0.7, rnd, [], P2); }
      }
      TRAMO.puntos = PUNTOS; ponerVallas(V2);
      /* 9-dic (Carlos: «cogemos a la gente del modelo viejo y las mejoramos»): las personas de Quaternius del simulador viejo (recursos/gente-motor.js); mientras cargan, figuras sencillas */
      const conQ = () => { const per = P2.map(p => [p[0], p[1], p[2], p[6], p[7], 0.95 + p[5] * 0.1, p[5], p[5] > 0.55]); const g = window.GENTE && GENTE.poner(per); if (g) { g.name = 'publico'; G.add(g); return true; } return false; };
      if (!conQ()) { const prov = new THREE.Group(); prov.name = 'publico-provisional'; const G0 = G; G = prov; ponerPublico(P2); G = G0; G.add(prov);
        if (window.GENTE) GENTE.cargar().then(L => { if (!L || G !== G0) return; if (conQ()) { G0.remove(prov); prov.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } }); }
      v3.escena.add(G);
      /* 18-dic noche (Carlos, salida de Tejadilla: «hundidos los muñecos»): el público se coloca al empezar, antes de que cargue el suelo del pueblo (cogía la altura del terreno general).
         Durante los primeros 20 s se vuelve a mirar el suelo que se ve y, si ha cambiado, se recoloca */
      { const G1 = G; let veces = 0; const reajusta = () => { if (G !== G1 || !G1.parent) return; let cambio = false; for (let i = P2.length - 1; i >= 0; i--) if (P2[i][8] != null && !pisa(P2[i][0], P2[i][1], P2[i][8])) { P2.splice(i, 1); cambio = true; } for (const p of P2) { const z2 = suelo(p[0], p[1], p[2]); if (Math.abs(z2 - p[2]) > 0.06) { p[2] = z2; cambio = true; } }
          if (cambio) { const vie = G1.getObjectByName('publico'); if (vie) { G1.remove(vie); conQ(); TRAMO.recolocado = (TRAMO.recolocado || 0) + 1; } } if (++veces < 8) setTimeout(reajusta, 2500); }; setTimeout(reajusta, 2500); }
      TRAMO.info = { nombre, tipo, L: Math.round(T.L), vallas: V2.length, publico: P2.length, sube: Math.round(sube), puntos: PUNTOS.length }; } catch (e) { TRAMO.error = String(e).slice(0, 200); } }
  window.TRAMO = { montar, quitar };
})();
