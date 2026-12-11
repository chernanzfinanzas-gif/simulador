/* GENERADOR DE PIELES (5-dic-2026) · Carlos: «se podría hacer un generador de "vestidos", de pieles».
   Una piel viste un bloque del Catastro SIN cambiar su forma: fachada por plantas (baja y altas), material, zócalo y teja.
   Cada piel es una textura de 512×512: mitad de arriba = planta alta (2,9 m), mitad de abajo = planta baja (2,9 m); de ancho, un módulo de `mod` metros.
   Los colores van en la textura; el vértice sólo añade una pequeña variación por casa. */
(function () {
  const PALETA = {
    caliza: { revoco: ['#e9dcc3', '#e3cfa8', '#d9bf91', '#efe6d6', '#e7c9a6', '#dccdb4', '#f2ede2'], piedra: ['#cdb48c', '#c4a77d', '#d6c09a'], madera: ['#5a3a22', '#6b4426', '#3f2a1a', '#4a5a3a', '#2f4a5a'], contra: ['#5b3b26', '#3e5a3a', '#7a5a3a', '#2f4a5a', '#6a2a22'], teja: [[0.80, 0.50, 0.36], [0.72, 0.44, 0.32], [0.66, 0.42, 0.33], [0.78, 0.56, 0.42]] },
  };
  // Las 8 pieles de casa de pueblo (zona de caliza: Sigüenza, Atienza, Medinaceli)
  const CASAS_CALIZA = [
    { id: 'c1', nombre: 'Revoco ocre, ventana pequeña con reja', muro: 'revoco', color: 1, mod: 3.4, ven: { w: 0.75, h: 1.0, reja: true, contra: null, recercado: true }, balcon: 'no', baja: 'puerta', zocalo: { alto: 0.8, tipo: 'piedra' } },
    { id: 'c2', nombre: 'Blanco con contraventanas verdes y balcón de forja', muro: 'revoco', color: 6, mod: 3.8, ven: { w: 0.85, h: 1.25, reja: false, contra: 1, recercado: false }, balcon: 'individual', baja: 'puerta', zocalo: { alto: 1.0, tipo: 'pintado', col: '#8c7a64' } },
    { id: 'c3', nombre: 'Piedra vista de caliza (sillarejo)', muro: 'piedra', color: 0, mod: 3.6, ven: { w: 0.7, h: 0.95, reja: true, contra: null, recercado: true }, balcon: 'no', baja: 'arco', zocalo: { alto: 0, tipo: 'no' } },
    { id: 'c4', nombre: 'Revoco tostado con balcón corrido', muro: 'revoco', color: 4, mod: 3.2, ven: { w: 0.9, h: 1.35, reja: false, contra: 0, recercado: true }, balcon: 'corrido', baja: 'puerta', zocalo: { alto: 0.7, tipo: 'piedra' } },
    { id: 'c5', nombre: 'Piedra abajo, revoco arriba, galería acristalada', muro: 'mixto', color: 3, mod: 4.2, ven: { w: 0.8, h: 1.1, reja: false, contra: null, recercado: true }, balcon: 'galeria', baja: 'puerta', zocalo: { alto: 0, tipo: 'no' } },
    { id: 'c6', nombre: 'Ocre oscuro con portón de cochera', muro: 'revoco', color: 2, mod: 4.4, ven: { w: 0.8, h: 1.15, reja: false, contra: 2, recercado: true }, balcon: 'no', baja: 'cochera', zocalo: { alto: 0.6, tipo: 'piedra' } },
    { id: 'c7', nombre: 'Encalada, puerta pintada y rejas', muro: 'revoco', color: 6, mod: 3.0, ven: { w: 0.7, h: 0.9, reja: true, contra: null, recercado: false }, balcon: 'no', baja: 'puerta', zocalo: { alto: 0.9, tipo: 'pintado', col: '#6f6a62' } },
    { id: 'c8', nombre: 'Crema con sillares en la esquina y balcones', muro: 'revoco', color: 5, mod: 3.6, ven: { w: 0.85, h: 1.3, reja: false, contra: 4, recercado: true }, balcon: 'individual', baja: 'puerta', zocalo: { alto: 0.9, tipo: 'piedra' }, sillares: true },
  ];
  function azar(sem) { let s = (sem * 9301 + 49297) % 233280 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function piedras(g, x0, y0, w, h, col, esc, rnd, sillar) {   // sillarejo: hiladas irregulares
    g.fillStyle = '#9b8a70'; g.fillRect(x0, y0, w, h);
    let y = y0; while (y < y0 + h) { const hh = (sillar ? 26 : 14 + rnd() * 14) * esc; let x = x0 - rnd() * 20 * esc;
      while (x < x0 + w) { const ww = (sillar ? 48 : 18 + rnd() * 34) * esc, k = 0.85 + rnd() * 0.25; const c = hex(col);
        g.fillStyle = `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`; g.beginPath(); const r = 3 * esc; const X = Math.max(x0, x) + 1.5, Y = y + 1.5, W = Math.min(x0 + w, x + ww) - X - 1.5, H = Math.min(y0 + h, y + hh) - Y - 1.5;
        if (W > 2 && H > 2) { g.roundRect ? g.roundRect(X, Y, W, H, r) : g.rect(X, Y, W, H); g.fill(); } x += ww; } y += hh; } }
  function revoco(g, x0, y0, w, h, col, rnd) { g.fillStyle = col; g.fillRect(x0, y0, w, h); const c = hex(col);
    for (let i = 0; i < w * h / 90; i++) { const k = 0.92 + rnd() * 0.12; g.fillStyle = `rgba(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0},.55)`; g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 2 + rnd() * 5, 2 + rnd() * 4); }
    const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,45,30,.10)'); g.fillStyle = gr; g.fillRect(x0, y0, w, h); }
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  /* dibuja la piel en un lienzo de 512×512 */
  /* variante de una piel para una casa concreta: la semilla sortea puerta, colores, ventanas, balcón, barandilla, zócalo y tienda */
  function variar(P0, sem) { const r = azar(sem * 7 + 3), P = JSON.parse(JSON.stringify(P0)), Z = PALETA.caliza;
    P.puerta = ['lisa', 'cuarterones', 'doshojas', 'arco', 'montante'][Math.floor(r() * 5)]; if (P0.baja === 'arco') P.puerta = 'arco';
    P.colPuerta = Z.madera[Math.floor(r() * Z.madera.length)]; if (P0.ven.contra != null) P.ven.contra = Math.floor(r() * Z.contra.length);
    P.ven.w = +(P0.ven.w * (0.88 + r() * 0.24)).toFixed(2); P.ven.h = +(P0.ven.h * (0.9 + r() * 0.2)).toFixed(2);
    if (P0.balcon === 'individual' || P0.balcon === 'no') { const q = r(); P.balcon = P0.balcon === 'no' ? (q < 0.25 ? 'individual' : 'no') : (q < 0.3 ? 'doble' : q < 0.4 ? 'corrido' : 'individual'); }
    P.baranda = ['recta', 'forja', 'pletina'][Math.floor(r() * 3)]; P.colBaranda = ['#1e1e1e', '#2b3a2e', '#3a2a22', '#1f2a36'][Math.floor(r() * 4)];
    if (P.zocalo.alto) P.zocalo.alto = +(P.zocalo.alto * (0.7 + r() * 0.6)).toFixed(2);
    P.tienda = P0.baja !== 'cochera' && r() < 0.16; P.toldo = ['#a3262a', '#1f5a3a', '#244a7a', '#b87a1a', '#5a3a6a'][Math.floor(r() * 5)];
    P.sem = sem; return P; }
  function dibujar(P, zona, sem) {
    const Z = PALETA[zona] || PALETA.caliza, rnd = azar(sem), W = 512, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const px = m => m / P.mod * W, py = m => m / 2.9 * (H / 2), col = Z.revoco[P.color % Z.revoco.length], pie = Z.piedra[P.color % Z.piedra.length], esc = 512 / (P.mod * 140);
    const mad = P.colPuerta || Z.madera[(sem >> 2) % Z.madera.length], con = P.ven.contra == null ? null : Z.contra[P.ven.contra % Z.contra.length];
    // muro: arriba (planta alta) y abajo (planta baja)
    if (P.muro === 'piedra') { piedras(g, 0, 0, W, H, pie, 1, rnd, false); }
    else if (P.muro === 'mixto') { revoco(g, 0, 0, W, H / 2, col, rnd); piedras(g, 0, H / 2, W, H / 2, pie, 1, rnd, false); g.fillStyle = 'rgba(70,55,40,.35)'; g.fillRect(0, H / 2 - 4, W, 8); }   // imposta
    else { revoco(g, 0, 0, W, H, col, rnd); }
    if (P.sillares) { for (let y = 0; y < H; y += 26) { const ww = (Math.floor(y / 26) % 2 ? 50 : 80); piedras(g, 0, y, ww, 26, pie, 1, rnd, true); } }
    // zócalo pintado o de piedra en la planta baja (además del zócalo de la base)
    if (P.zocalo.tipo === 'piedra' && P.zocalo.alto > 0) piedras(g, 0, H - py(P.zocalo.alto), W, py(P.zocalo.alto), pie, 1, rnd, false);
    if (P.zocalo.tipo === 'pintado') { g.fillStyle = P.zocalo.col; g.fillRect(0, H - py(P.zocalo.alto), W, py(P.zocalo.alto)); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, H - py(P.zocalo.alto), W, 3); }
    const ventana = (cx, yb, w, h, reja, conTr, recer) => { const x = cx - w / 2;
      if (recer) { g.fillStyle = P.muro === 'piedra' ? '#d9c9a8' : '#efe7d6'; g.fillRect(px(x - 0.13), yb - py(h + 0.13), px(w + 0.26), py(h + 0.26)); }
      g.fillStyle = '#2e3236'; g.fillRect(px(x), yb - py(h), px(w), py(h)); g.fillStyle = '#5c6670'; g.fillRect(px(x + 0.05), yb - py(h - 0.05), px(w / 2 - 0.07), py(h - 0.1)); g.fillRect(px(x + w / 2 + 0.02), yb - py(h - 0.05), px(w / 2 - 0.07), py(h - 0.1));
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(px(x + 0.08), yb - py(h - 0.1), px(0.08), py(h * 0.5));
      if (conTr) { g.fillStyle = conTr; g.fillRect(px(x - 0.36), yb - py(h), px(0.33), py(h)); g.fillRect(px(x + w + 0.03), yb - py(h), px(0.33), py(h)); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 1; k < 8; k++) { g.fillRect(px(x - 0.36), yb - py(h) + py(h) * k / 8, px(0.33), 1.5); g.fillRect(px(x + w + 0.03), yb - py(h) + py(h) * k / 8, px(0.33), 1.5); } }
      if (reja) { g.fillStyle = '#1f1f1f'; for (let k = 0; k <= 5; k++) g.fillRect(px(x + k * w / 5) - 1.5, yb - py(h), 3, py(h)); g.fillRect(px(x), yb - py(h * 0.5), px(w), 3); }
      g.fillStyle = P.muro === 'piedra' ? '#cbb994' : '#e8e0cf'; g.fillRect(px(x - 0.1), yb, px(w + 0.2), py(0.08));   // vierteaguas
    };
    const cx = P.mod / 2;
    // PLANTA ALTA (mitad de arriba)
    const yv = py(2.9 - 0.75);
    if (P.balcon === 'galeria') { const x = 0.25, w = P.mod - 0.5, y0 = py(0.35); g.fillStyle = '#f4f1ea'; g.fillRect(px(x), y0, px(w), py(2.2)); const n = Math.max(3, Math.round(w / 0.55));
      for (let k = 0; k < n; k++) { g.fillStyle = '#3d454c'; g.fillRect(px(x + 0.06 + k * w / n), y0 + py(0.08), px(w / n - 0.1), py(1.4)); g.fillStyle = '#6a7680'; g.fillRect(px(x + 0.1 + k * w / n), y0 + py(0.12), px(w / n - 0.18), py(0.6)); }
      g.fillStyle = '#e9e3d6'; g.fillRect(px(x), y0 + py(1.5), px(w), py(0.7)); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px(x), y0 + py(2.2), px(w), 6); }
    else { ventana(cx, yv, P.ven.w, P.ven.h, P.ven.reja, con, P.ven.recercado);
      if (P.balcon && P.balcon !== 'no') { g.fillStyle = '#2e3236'; g.fillRect(px(cx - P.ven.w / 2), yv - py(0.02), px(P.ven.w), py(0.02) + 2); g.fillRect(px(cx - P.ven.w / 2 + 0.05), yv - py(0.02), px(P.ven.w - 0.1), -py(0.0));
        g.fillStyle = '#2e3236'; g.fillRect(px(cx - P.ven.w / 2), yv, px(P.ven.w), -py(0) ); g.fillStyle = '#3a3f46'; g.fillRect(px(cx - P.ven.w / 2), yv - py(0.0), px(P.ven.w), py(0.0));
        g.fillStyle = '#2e3236'; g.fillRect(px(cx - P.ven.w / 2), yv, px(P.ven.w), py(0.75)); } }   // puerta-balcón: la ventana baja hasta el suelo del balcón (losa y barandilla en 3D)
    g.fillStyle = 'rgba(40,30,20,.28)'; g.fillRect(0, 0, W, py(0.12));   // sombra del alero
    // PLANTA BAJA (mitad de abajo)
    const yb = H - py(0.05);
    if (P.baja === 'cochera') { const w = 2.4, x = cx - w / 2; g.fillStyle = '#d6cbb5'; g.fillRect(px(x - 0.15), yb - py(2.45), px(w + 0.3), py(2.45)); g.fillStyle = mad; g.fillRect(px(x), yb - py(2.3), px(w), py(2.3)); g.fillStyle = 'rgba(0,0,0,.3)'; for (let k = 1; k < 8; k++) g.fillRect(px(x + k * w / 8), yb - py(2.3), 2, py(2.3)); }
    else if (P.tienda) { const w = Math.min(P.mod - 0.8, 2.6), x = cx - w / 2; g.fillStyle = '#5a4a3a'; g.fillRect(px(x - 0.12), yb - py(2.45), px(w + 0.24), py(2.45));
      g.fillStyle = '#2f3a40'; g.fillRect(px(x), yb - py(2.3), px(w), py(2.3)); g.fillStyle = '#7d8d96'; g.fillRect(px(x + 0.08), yb - py(2.2), px(w * 0.62), py(1.6)); g.fillStyle = 'rgba(255,240,200,.35)'; g.fillRect(px(x + 0.12), yb - py(1.4), px(w * 0.55), py(0.7));   // escaparate con algo dentro
      g.fillStyle = '#4a3020'; g.fillRect(px(x + w * 0.7), yb - py(2.2), px(w * 0.27), py(2.2)); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(px(x + w * 0.73), yb - py(2.1), px(w * 0.2), py(1.0)); }
    else { const dx = P.mod > 3.5 ? cx - 0.9 : cx, w = P.puerta === 'doshojas' ? 1.3 : 1.0, x = dx - w / 2, arco = P.baja === 'arco' || P.puerta === 'arco';
      g.fillStyle = P.muro === 'piedra' ? '#d9c9a8' : '#ded4c0'; g.fillRect(px(x - 0.16), yb - py(2.3), px(w + 0.32), py(2.3)); if (arco) { g.beginPath(); g.arc(px(dx), yb - py(2.0), px(w / 2 + 0.16), Math.PI, 0); g.fill(); }
      g.fillStyle = mad; g.fillRect(px(x), yb - py(2.1), px(w), py(2.1)); if (arco) { g.beginPath(); g.arc(px(dx), yb - py(2.0), px(w / 2), Math.PI, 0); g.fill(); }
      if (P.puerta === 'cuarterones') { g.fillStyle = 'rgba(0,0,0,.28)'; for (const [qx, qy] of [[0.12, 0.25], [0.55, 0.25], [0.12, 1.15], [0.55, 1.15]]) g.strokeRect(px(x + qx * w), yb - py(2.1 - qy), px(0.33 * w), py(0.75)); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.35)'; for (const [qx, qy] of [[0.12, 0.25], [0.55, 0.25], [0.12, 1.15], [0.55, 1.15]]) g.strokeRect(px(x + qx * w), yb - py(2.1 - qy), px(0.33 * w), py(0.75)); }
      else if (P.puerta === 'doshojas') { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(px(dx) - 2, yb - py(2.1), 4, py(2.1)); g.fillStyle = 'rgba(0,0,0,.2)'; for (const k of [0.25, 0.75]) g.fillRect(px(x + k * w) - 1, yb - py(1.9), 2, py(1.6)); }
      else if (P.puerta === 'montante') { g.fillStyle = '#6c7680'; g.fillRect(px(x + 0.08), yb - py(2.05), px(w - 0.16), py(0.4)); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(px(x), yb - py(1.62), px(w), 3); }
      else { g.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 1; k < 5; k++) g.fillRect(px(x + k * w / 5), yb - py(2.0), 2, py(2.0)); }
      g.fillStyle = '#c9a54a'; g.fillRect(px(x + w - 0.18), yb - py(1.05), 5, 5);
      if (P.mod > 3.5) ventana(cx + 0.85, yb - py(0.95), Math.min(0.8, P.ven.w), 0.95, true, null, P.ven.recercado); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function texTeja(tono) { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const [r0, g0, b0] = tono.map(v => v * 255); g.fillStyle = `rgb(${r0 * 0.6 | 0},${g0 * 0.6 | 0},${b0 * 0.6 | 0})`; g.fillRect(0, 0, N, N);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const x = k * 32 + (r % 2) * 16, y = r * 32, v = 0.85 + rnd() * 0.3; const gr = g.createLinearGradient(x, 0, x + 32, 0);
      gr.addColorStop(0, `rgb(${r0 * v * 0.62 | 0},${g0 * v * 0.6 | 0},${b0 * v * 0.58 | 0})`); gr.addColorStop(0.5, `rgb(${Math.min(255, r0 * v) | 0},${Math.min(255, g0 * v) | 0},${Math.min(255, b0 * v) | 0})`); gr.addColorStop(1, `rgb(${r0 * v * 0.62 | 0},${g0 * v * 0.6 | 0},${b0 * v * 0.58 | 0})`);
      g.fillStyle = gr; g.fillRect(x, y, 30, 30); g.fillStyle = 'rgba(40,30,25,.45)'; g.fillRect(x, y + 28, 32, 4); if (rnd() < 0.12) { g.fillStyle = 'rgba(70,80,50,.35)'; g.fillRect(x + 4, y + 6, 18, 14); } }   // algún liquen
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t; }
  const BAR = {}; function texBaranda(tipo, col) { const k = tipo + col; if (BAR[k]) return BAR[k]; const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = col; g.strokeStyle = col;
    g.fillRect(0, 0, W, 9); g.fillRect(0, H - 7, W, 7);   // pasamanos y pletina de abajo
    if (tipo === 'recta') for (let x = 6; x < W; x += 16) g.fillRect(x, 0, 4, H);
    else if (tipo === 'pletina') { for (let x = 6; x < W; x += 21) g.fillRect(x, 0, 5, H); g.fillRect(0, H * 0.72, W, 5); }
    else { g.lineWidth = 3.5; for (let x = 0; x < W; x += 32) { g.fillRect(x + 2, 0, 3.5, H); g.beginPath(); g.moveTo(x + 4, H * 0.3); g.bezierCurveTo(x + 18, H * 0.15, x + 30, H * 0.45, x + 16, H * 0.55); g.bezierCurveTo(x + 4, H * 0.65, x + 14, H * 0.85, x + 30, H * 0.78); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return BAR[k] = t; }
  const TOL = {}; function texToldo(col) { if (TOL[col]) return TOL[col]; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 128, 64); g.fillStyle = col; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 16, 64);
    g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 54, 128, 10); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return TOL[col] = t; }
  window.PIELES = { CASAS_CALIZA, PALETA, dibujar, texTeja, variar, texBaranda, texToldo };
})();
