/* decorados.js (7-dic-2026) — plazas y parques en los huecos de los pueblos grandes (Carlos: «decorar huecos en ciudades con parques, plazas y demás… a ver cómo queda Sigüenza»).
   Entrada: el parche del pueblo P (rejilla de 1 m: P.nx, P.ny, P.x0, P.y0, P.h, P.tp, P.patio) y alt(k) = altura del suelo de la celda.
   Hace: manchas de patio sin casas → plaza (150–900 m²) o parque (> 900 m²). Marca el suelo (P.patio: 2 = empedrado, 3 = césped, 4 = paseo de grava),
   pone fuentes, bancos y farolas (InstancedMesh en P.grupo) y devuelve los árboles para el plantador: [x, y, z, especie, variante, escala, giro, semilla]. */
window.DECORADOS = (function () {
  const T = () => window.THREE;
  const hsh = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  let PIEZAS = null;
  function piezas() { if (PIEZAS) return PIEZAS; const L = c => new (T().MeshLambertMaterial)({ color: c }), piedra = L(0xb8ad94), madera = L(0x7a5a3a), hierro = L(0x2e3236), agua = new (T().MeshLambertMaterial)({ color: 0x5b7f96 }), luz = new (T().MeshBasicMaterial)({ color: 0xfff1c8 });
    const juntar = partes => { const G = new (T().Group)(); for (const [g, m, x, y, z, ry] of partes) { const me = new (T().Mesh)(g, m); me.position.set(x, y, z); if (ry) me.rotation.y = ry; G.add(me); } return G; };
    const caja = (w, h, d) => new (T().BoxGeometry)(w, h, d), cil = (r1, r2, h, n) => new (T().CylinderGeometry)(r1, r2, h, n || 12);
    /* fuente de pilón octogonal con columna y taza */
    const fuente = juntar([[cil(2.3, 2.4, 0.6, 8), piedra, 0, 0.3, 0], [cil(2.05, 2.05, 0.05, 8), agua, 0, 0.55, 0], [cil(0.28, 0.34, 1.6, 8), piedra, 0, 1.1, 0], [cil(0.75, 0.3, 0.25, 12), piedra, 0, 1.95, 0], [cil(0.12, 0.18, 0.5, 8), piedra, 0, 2.3, 0], [new (T().SphereGeometry)(0.16, 8, 6), piedra, 0, 2.6, 0]]);
    /* banco de listones de madera con patas de hierro (mira hacia +z) */
    const banco = juntar([[caja(1.8, 0.06, 0.45), madera, 0, 0.45, 0], [caja(1.8, 0.4, 0.05), madera, 0, 0.72, -0.22], [caja(0.06, 0.45, 0.45), hierro, -0.8, 0.22, 0], [caja(0.06, 0.45, 0.45), hierro, 0.8, 0.22, 0]]);
    /* farola de fundición */
    const farola = juntar([[cil(0.07, 0.1, 3.6, 8), hierro, 0, 1.8, 0], [cil(0.16, 0.16, 0.25, 8), hierro, 0, 0.12, 0], [caja(0.35, 0.45, 0.35), luz, 0, 3.75, 0], [new (T().ConeGeometry)(0.3, 0.25, 4), hierro, 0, 4.1, 0, Math.PI / 4]]);
    return PIEZAS = { fuente, banco, farola }; }
  /* varias copias de una pieza (Group de mallas) como InstancedMesh por malla */
  /* 7-dic: unos segundos después (con el suelo del pueblo ya hecho) fuentes, bancos y farolas se bajan o suben al suelo que se ve */
  function reajustar(G) { const M = new (T().Matrix4)(), p = new (T().Vector3)(), q = new (T().Quaternion)(), s = new (T().Vector3)(); let n = 0;
    G.traverse(im => { if (!im.isInstancedMesh || !im.userData.base) return; const B = im.userData.base; for (let i = 0; i < im.count; i++) { const [x, y, z0] = B[i], zs = window.C5 && C5.sueloVis ? C5.sueloVis(x, y) : null; if (zs == null || Math.abs(zs - z0) < 0.03) continue;
      im.getMatrixAt(i, M); M.decompose(p, q, s); p.y += zs - z0; M.compose(p, q, s); im.setMatrixAt(i, M); n++; } im.instanceMatrix.needsUpdate = true; }); return n; }
  function instanciar(G, lista, nombre) { const out = new (T().Group)(); out.name = nombre; if (!lista.length) return out; const M = new (T().Matrix4)(), Q = new (T().Quaternion)(), V = new (T().Vector3)(), S = new (T().Vector3)(1, 1, 1), E = new (T().Vector3)(0, 1, 0);
    for (const me of G.children) { const im = new (T().InstancedMesh)(me.geometry, me.material, lista.length); me.updateMatrix(); lista.forEach(([x, z, y, ry], i) => { Q.setFromAxisAngle(E, ry || 0); V.set(x, z, -y); M.compose(V, Q, S).multiply(me.matrix); im.setMatrixAt(i, M); }); im.userData.base = lista.map(([x, z, y]) => [x, y, z]); im.castShadow = true; im.receiveShadow = true; out.add(im); } return out; }
  /* 23-dic: por partes (cada yield puede ceder el paso al dibujo; mundo-motor.js) */ function pueblo(P, alt) { let q; const it = puebloG(P, alt); while (!(q = it.next()).done); return q.value; }
  function* puebloG(P, alt) { if (!P.patio || P.decorado) return null; P.decorado = true; const nx = P.nx, ny = P.ny, N = nx * ny, casa = new Uint8Array(N);
    /* 15-dic (km 1,4 de Vicálvaro: árboles y bancos de plaza dentro de un bloque): el suelo de patio que pisa un bloque del relleno de Madrid no se decora */ try { if (window.C5 && C5.enEdificioL) { let nQ = 0; for (let k0 = 0; k0 < N; k0 += 4096) { yield; for (let k = k0, k1 = Math.min(N, k0 + 4096); k < k1; k++) if (P.patio[k] && C5.enEdificioL(P.x0 + (k % nx) + 0.5, P.y0 + Math.floor(k / nx) + 0.5)) { P.patio[k] = 0; nQ++; } } P.patioBajoBloque = nQ; } } catch (e) {}
    /* casas (con 2 m de margen) */
    for (const c of (P.casas || [])) { yield; const p = c.p; if (!p || p.length < 3) continue; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of p) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); }
      const i0 = Math.max(0, Math.floor(a0 - P.x0) - 2), i1 = Math.min(nx - 1, Math.ceil(a1 - P.x0) + 2), j0 = Math.max(0, Math.floor(b0 - P.y0) - 2), j1 = Math.min(ny - 1, Math.ceil(b1 - P.y0) + 2);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = P.x0 + i + 0.5, y = P.y0 + j + 0.5; let dentro = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const qa = p[a], qb = p[b], xa = qa[0], ya = qa[1], xb = qb[0], yb = qb[1]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) dentro = !dentro; }   /* 24-dic P107 */
        if (dentro) for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) casa[jj * nx + ii] = 1; } } }
    /* manchas de patio libre */
    const lab = new Int32Array(N).fill(-1), manchas = []; for (let k0 = 0; k0 < N; k0 += 8192, yield) for (let k = k0, k1 = Math.min(N, k0 + 8192); k < k1; k++) { if (lab[k] >= 0 || P.patio[k] !== 1 || casa[k] || P.h[k] < 0) continue; const id = manchas.length, cel = [k]; lab[k] = id;
      let calle = false; for (let q = 0; q < cel.length; q++) { const c = cel[q], i = c % nx, j = (c - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const r = jj * nx + ii; if (P.tp[r]) calle = true; if (lab[r] < 0 && P.patio[r] === 1 && !casa[r] && P.h[r] >= 0) { lab[r] = id; cel.push(r); } } }
      cel.calle = calle; manchas.push(cel); }   /* 7-dic: si la mancha no toca ninguna calle es un patio interior de manzana: jardín, sin fuente ni bancos */
    const arboles = [], fuentes = [], bancos = [], farolas = []; let nPl = 0, nPq = 0;
    const libreEn = (i, j, id) => i >= 0 && j >= 0 && i < nx && j < ny && lab[j * nx + i] === id;
    const holgura = (i, j, id, r) => { for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (!libreEn(i + di, j + dj, id)) return false; return true; };
    const una = (cel, id) => { const A = cel.length; if (A < 150) return; let si = 0, sj = 0; for (const k of cel) { si += k % nx; sj += Math.floor(k / nx); } let ci = Math.round(si / A), cj = Math.round(sj / A);
      if (!libreEn(ci, cj, id)) { let best = null, bd = 1e9; for (const k of cel) { const i = k % nx, j = (k - i) / nx, d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd && holgura(i, j, id, 3)) { bd = d; best = [i, j]; } } if (!best) return; [ci, cj] = best; }
      const W = (i, j) => [P.x0 + i + 0.5, P.y0 + j + 0.5], s = id * 7919 + P.x0;
      if (!cel.calle) { /* JARDÍN interior: césped y 1–3 árboles */ (P.decorJardin = (P.decorJardin || 0) + 1); for (const k of cel) P.patio[k] = 3; const nA = Math.min(3, Math.floor(A / 200) + 1);
        for (let a = 0; a < nA; a++) { const ang = a * 2.1 + hsh(ci, cj, s) * 6.28, r = a ? Math.min(7, Math.sqrt(A) * 0.3) : 0, ti = Math.round(ci + Math.cos(ang) * r), tj = Math.round(cj + Math.sin(ang) * r); if (!holgura(ti, tj, id, 2)) continue; const [tx, ty] = W(ti, tj);
          arboles.push([tx, ty, alt(tj * nx + ti), hsh(ti, tj, s + 3) < 0.5 ? 'olmo' : 'platano', Math.floor(hsh(ti, tj, s) * 6), 0.8 + hsh(ti, tj, s + 1) * 0.25, hsh(ti, tj, s + 2) * 6.283, Math.floor(hsh(ti, tj, s + 4) * 97)]); } return; }
      if (A <= 900) { /* PLAZA */ nPl++; (P.decorPlazas = P.decorPlazas || []).push([P.x0 + ci, P.y0 + cj, A]); for (const k of cel) P.patio[k] = 2; const [fx, fy] = W(ci, cj), hf = alt(cj * nx + ci);
        if (holgura(ci, cj, id, 3)) { fuentes.push([fx, hf, fy, hsh(ci, cj, s) * 6.283]);
          for (let a = 0; a < 4; a++) { const ang = a * Math.PI / 2 + 0.3, bi = Math.round(ci + Math.cos(ang) * 4.2), bj = Math.round(cj + Math.sin(ang) * 4.2); if (libreEn(bi, bj, id)) { const [bx, by] = W(bi, bj); bancos.push([bx, alt(bj * nx + bi), by, Math.atan2(fx - bx, -(fy - by)) ]); } } }
        const esp = hsh(ci, cj, s + 3) < 0.6 ? 'platano' : 'olmo', nA = A > 450 ? 8 : 4;
        for (let a = 0; a < nA; a++) { const ang = a * 2 * Math.PI / nA + 0.785, r = A > 450 ? 9 : 6.5, ti = Math.round(ci + Math.cos(ang) * r), tj = Math.round(cj + Math.sin(ang) * r); if (!holgura(ti, tj, id, 1)) continue; const [tx, ty] = W(ti, tj); arboles.push([tx, ty, alt(tj * nx + ti), esp, Math.floor(hsh(ti, tj, s) * 6), 0.9 + hsh(ti, tj, s + 1) * 0.2, hsh(ti, tj, s + 2) * 6.283, Math.floor(hsh(ti, tj, s + 4) * 97)]); }
        for (let a = 0; a < 4; a++) { const ang = a * Math.PI / 2 + 1.1, r = Math.min(11, Math.sqrt(A) * 0.42), li = Math.round(ci + Math.cos(ang) * r), lj = Math.round(cj + Math.sin(ang) * r); if (libreEn(li, lj, id)) { const [lx, ly] = W(li, lj); farolas.push([lx, alt(lj * nx + li), ly, 0]); } }
      } else { /* PARQUE: césped, paseos en cruz por el centro, árboles cada ~9 m, bancos junto a los paseos */ nPq++;
        for (const k of cel) { const i = k % nx, j = (k - i) / nx; P.patio[k] = Math.abs(i - ci) <= 1 || Math.abs(j - cj) <= 1 ? 4 : 3; }
        const MEZ = [['platano', 0.4], ['olmo', 0.25], ['chopo', 0.15], ['pinonero', 0.2]];
        for (let j = 0; j < ny; j += 9) for (let i = 0; i < nx; i += 9) { const ti = i + Math.floor(hsh(i, j, s) * 6) - 3, tj = j + Math.floor(hsh(i, j, s + 1) * 6) - 3; if (!holgura(ti, tj, id, 2) || Math.abs(ti - ci) <= 3 || Math.abs(tj - cj) <= 3) continue;
          let u = hsh(ti, tj, s + 5), esp = 'platano'; for (const [e, p] of MEZ) { if (u < p) { esp = e; break; } u -= p; }
          const [tx, ty] = W(ti, tj); arboles.push([tx, ty, alt(tj * nx + ti), esp, Math.floor(hsh(ti, tj, s + 6) * 6), 0.85 + hsh(ti, tj, s + 7) * 0.3, hsh(ti, tj, s + 8) * 6.283, Math.floor(hsh(ti, tj, s + 9) * 97)]); }
        for (const [di, dj, ry] of [[1, 0, 0], [-1, 0, 0], [0, 1, Math.PI / 2], [0, -1, Math.PI / 2]]) for (let r = 8; r < 200; r += 15) { const bi = ci + di * r + (dj ? 3 : 0), bj = cj + dj * r + (di ? 3 : 0); if (!libreEn(bi, bj, id)) break; const [bx, by] = W(bi, bj); bancos.push([bx, alt(bj * nx + bi), by, ry + Math.PI]); if (r % 30 === 8) { const [lx, ly] = W(ci + di * r - (dj ? 3 : 0), cj + dj * r - (di ? 3 : 0)); farolas.push([lx, alt(bj * nx + bi), ly, 0]); } }
        if (holgura(ci, cj, id, 3)) fuentes.push([...(([x, y]) => [x, alt(cj * nx + ci), y])(W(ci, cj)), 0]); } }; for (let q = 0; q < manchas.length; q++) { yield; una(manchas[q], q); } yield;
    const Pz = piezas(), G = new (T().Group)(); G.name = 'decorados';
    /* 7-dic noche (Carlos: «esa farola en medio de la carretera»): nada de mobiliario ni árboles sobre la calzada ni a menos de 1,5 m de su borde */
    { const cc = window.C5 && C5.carreteraCerca, fuera = (x, y) => { if (!cc) return true; const c = cc(x, y); return !c || c.d > c.w + 1.5; }; let q = 0;
      for (const L of [fuentes, bancos, farolas]) for (let i = L.length - 1; i >= 0; i--) if (!fuera(L[i][0], L[i][2])) { L.splice(i, 1); q++; }
      for (let i = arboles.length - 1; i >= 0; i--) if (!fuera(arboles[i][0], arboles[i][1])) { arboles.splice(i, 1); q++; } P.decorQuitados = q; }
    G.add(instanciar(Pz.fuente, fuentes.map(([x, z, y, r]) => [x, z, y, r]), 'fuentes')); G.add(instanciar(Pz.banco, bancos.map(([x, z, y, r]) => [x, z, y, r]), 'bancos')); G.add(instanciar(Pz.farola, farolas.map(([x, z, y]) => [x, z, y, 0]), 'farolas'));
    if (P.grupo) P.grupo.add(G); setTimeout(() => { try { P.decorReaj = reajustar(G); } catch (e) {} }, 4000); P.decorArb = arboles; P.decor = { plazas: nPl, parques: nPq, jardines: P.decorJardin || 0, arboles: arboles.length, fuentes: fuentes.length, bancos: bancos.length, farolas: farolas.length };
    return { arboles, grupo: G, resumen: P.decor }; }
  return { pueblo, puebloG };
})();
