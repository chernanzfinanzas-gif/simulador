/* hojas-motor.js (9-dic-2026) — Carlos: «las hojas bajo los árboles en otoño».
   El manto de hojas del probador (recursos/plantas/manto-hojas.png: 16 hojas escaneadas, Deep Autumn / ffish.asia, CC0) en un disco bajo cada árbol de hoja caduca
   (ARBOLES.E[especie].caduco) a menos de 90 m de la bici: en otoño bajo todos, del tamaño de su copa; en invierno ralo y sólo bajo algunos. Nunca bajo los de hoja perenne.
   Los árboles los da el plantador (C5.PLANT.arbolesCerca). Se rehace cada 35 m de avance. */
window.HOJAS = (function () {
  const R = 90, REHACER = 35, H = { g: null, x: null, y: null, est: null, mat: null, geo: null };
  const azar = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  function material() { if (H.mat) return H.mat;
    /* reserva mientras carga la foto: hojas pintadas en ocres, naranjas y rojos */
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), COL = ['#b5651d', '#c8842a', '#a0522d', '#d4a017', '#8b3a1a', '#c26a2a', '#9a6b2f'];
    for (let k = 0; k < 520; k++) { const r = Math.hypot(azar(k, 1) - 0.5, azar(k, 2) - 0.5); if (r > 0.48) continue; const x = azar(k, 1) * 256, y = azar(k, 2) * 256, s = 5 + azar(k, 3) * 7;
      g.save(); g.translate(x, y); g.rotate(azar(k, 4) * 6.28); g.fillStyle = COL[k % COL.length]; g.globalAlpha = 0.95 - r; g.beginPath(); g.ellipse(0, 0, s, s * 0.55, 0, 0, 7); g.fill(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    H.mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    new THREE.TextureLoader().load('recursos/plantas/manto-hojas.png', tx => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; H.mat.map = tx; H.mat.needsUpdate = true; }, undefined, () => {});
    return H.mat; }
  function rehacer(X, Y, est) { const C5 = window.C5, PL = C5 && C5.PLANT, E = window.ARBOLES && ARBOLES.E; if (!PL || !PL.arbolesCerca || !E) return false;
    const L = PL.arbolesCerca(X, Y, R), pos = []; let n = 0; if (!L.length) return false;   /* el plantador aún no tiene los árboles (cambio de estación): se vuelve a probar */
    for (const t of L) { const sp = E[t[3]]; if (!sp || !sp.caduco) continue; if (Math.hypot(t[0] - X, t[1] - Y) > R) continue;
      if (est === 3 && azar(t[0], t[1]) > 0.35) continue;   /* invierno: bajo uno de cada tres, y ralo */
      const r = (2.4 + azar(t[1], t[0]) * 1.4) * (t[5] || 1) * (est === 3 ? 0.7 : 1); let z = null; try { z = C5.sueloVis(t[0], t[1]); } catch (e) {} if (z == null) z = t[2];
      let nx = 0, ny = 0; try { const h = (dx, dy) => { const v = C5.sueloVis(t[0] + dx, t[1] + dy); return v == null ? z : v; }; nx = (h(-r, 0) - h(r, 0)) / (2 * r); ny = (h(0, -r) - h(0, r)) / (2 * r); } catch (e) {}   /* inclinado como el suelo, para que no se entierre en ladera */
      pos.push([t[0], t[1], z, r, azar(t[0] * 3, t[1]) * 6.283, nx, ny]); n++; }
    const G = new THREE.Group(); G.name = 'hojas de otoño';
    if (pos.length) { if (!H.geo) H.geo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2); const im = new THREE.InstancedMesh(H.geo, material(), pos.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
      const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), qs = new THREE.Quaternion();
      pos.forEach(([x, y, z, r, a, nx, ny], i) => { e.set(0, a, 0); q.setFromEuler(e); nrm.set(nx, 1, -ny).normalize(); qs.setFromUnitVectors(up, nrm); q.premultiply(qs); sc.set(r, 1, r); M.compose(new THREE.Vector3(x, z + 0.06, -y), q, sc); im.setMatrixAt(i, M); }); im.receiveShadow = true; im.renderOrder = 1; im.computeBoundingSphere(); G.add(im); }
    if (H.g) H.g.parent && H.g.parent.remove(H.g); H.g = G; v3.escena.add(G); H.x = X; H.y = Y; H.est = est; HOJAS.estado = { discos: n, arboles: L.length }; return true; }
  setInterval(() => { try { if (!window.v3 || !v3.escena || !window.Rodar || !Rodar.pos || !window.C5 || !C5.estacion) return; const est = C5.estacion();
      if (window.HOJAS_OFF || (est !== 2 && est !== 3)) { if (H.g) { H.g.parent && H.g.parent.remove(H.g); H.g = null; H.x = null; } return; }
      const X = Rodar.pos.x, Y = Rodar.pos.y; if (H.x == null || H.est !== est || Math.hypot(X - H.x, Y - H.y) > REHACER) rehacer(X, Y, est); } catch (e) { HOJAS.error = String(e).slice(0, 200); } }, 1200);
  return { estado: null, error: null };
})();
