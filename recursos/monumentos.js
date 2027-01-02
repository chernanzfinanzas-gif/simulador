/* Generador de edificios del simulador (categoría 1: bloques de pisos).
   Cada edificio sale de una semilla: misma semilla → mismo edificio; semillas distintas → combinaciones distintas.
   Pensado para usarse igual en la galería y en el simulador (necesita THREE). */
(function (G) {
  'use strict';
  const PXM = 22;   // píxeles de textura por metro de fachada

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const elige = (r, L) => L[Math.floor(r() * L.length) % L.length];
  const entre = (r, a, b) => a + (b - a) * r();
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  const mezcla = (c, d, t) => { const a = [c >> 16 & 255, c >> 8 & 255, c & 255], b = [d >> 16 & 255, d >> 8 & 255, d & 255]; return a.map((x, i) => Math.round(x + (b[i] - x) * t)).reduce((s, x) => s * 256 + x, 0); };

  /* gamas por zona: qué fachadas y tejados caben en cada una */
  const FACHADAS = {
    ladrilloRojo: { tipo: 'ladrillo', base: 0x9c4a32, junta: 0xc9b9a4 }, ladrilloOcre: { tipo: 'ladrillo', base: 0xb57a45, junta: 0xd6c6ad },
    ladrilloVisto: { tipo: 'ladrillo', base: 0xa86448, junta: 0xb9a48c }, revocoBlanco: { tipo: 'revoco', base: 0xe9e4da }, revocoCrema: { tipo: 'revoco', base: 0xe3d3b0 },
    revocoOcre: { tipo: 'revoco', base: 0xd2a56c }, revocoGris: { tipo: 'revoco', base: 0xb7b5af }, revocoSalmon: { tipo: 'revoco', base: 0xdca98e }, aplacado: { tipo: 'aplacado', base: 0xcfc6b5 },
    granito: { tipo: 'piedra', base: 0x9d978b, junta: 0x6b665c }, granitoDorado: { tipo: 'piedra', base: 0xa8977a, junta: 0x6e6352 }, pizarraMamp: { tipo: 'piedra', base: 0x4f4c48, junta: 0x2e2c2a, fina: true }, cuarcita: { tipo: 'piedra', base: 0x9a7f63, junta: 0x5e4c3c, fina: true }, calizaTosca: { tipo: 'piedra', base: 0xc9bc9f, junta: 0x9a8f7a },
    encalado: { tipo: 'revoco', base: 0xf3f1ea },
    sillarCaliza: { tipo: 'sillar', base: 0xd6c6a0, junta: 0xb8a886 }, sillarBlanco: { tipo: 'sillar', base: 0xeae6dc, junta: 0xcac4b6 }, sillarGranito: { tipo: 'sillar', base: 0xa49e92, junta: 0x7d776c }, sillarOscuro: { tipo: 'sillar', base: 0x8a857a, junta: 0x5e5a52 }, sillarOcre: { tipo: 'sillar', base: 0xc9a86a, junta: 0xa48a58 }, adobe: { tipo: 'revoco', base: 0xb89a74 }
  };
  const CARPINTERIA = [0xf2f2ee, 0xf2f2ee, 0x6b4a2e, 0x8f9499, 0x3d3f42, 0x2f5d3a];
  const PERSIANA = [0xe8e4d8, 0xd9cbb0, 0x8a6a48, 0x9aa0a4, 0x6f7f6a];
  const TOLDO = [0x2f6db5, 0xb83a2e, 0x2e8b57, 0xd9a400, 0x7a3f8a, 0x444444, 0xe06a1f];
  const RÓTULOS = ['BAR', 'FARMACIA', 'PANADERÍA', 'FRUTERÍA', 'PELUQUERÍA', 'ESTANCO', 'MERCERÍA', 'CAFETERÍA', 'FERRETERÍA', 'ÓPTICA', 'CARNICERÍA', 'LIBRERÍA', 'BAZAR', 'INMOBILIARIA', 'BANCO', 'ALIMENTACIÓN', 'TALLER', 'CLÍNICA DENTAL'];
  const AZOTEAS = ['antepecho', 'grava', 'tendederos', 'solares', 'atico', 'maquinas'];
  const AZ_NOMBRE = { antepecho: 'Transitable con antepecho', grava: 'Grava con ascensor y depósitos', tendederos: 'Tendederos y antenas', solares: 'Placas solares', atico: 'Ático con terraza y pérgola', maquinas: 'Máquinas y barandilla' };

  /* ---------- parámetros de un bloque a partir de su semilla ---------- */
  function paramsBloque(seed, zona, extra) {
    const r = rng(seed * 9973 + 17), lujo = zona === 'lujo';
    const gamas = lujo ? ['aplacado', 'sillarCaliza', 'revocoBlanco', 'revocoCrema', 'aplacado'] : zona === 'centro' ? ['ladrilloRojo', 'ladrilloOcre', 'revocoCrema', 'revocoOcre', 'revocoBlanco', 'revocoSalmon']
      : zona === 'pueblo' ? ['revocoBlanco', 'revocoCrema', 'revocoOcre', 'ladrilloVisto', 'revocoSalmon']
        : ['ladrilloRojo', 'ladrilloOcre', 'ladrilloVisto', 'revocoBlanco', 'revocoGris', 'revocoCrema', 'aplacado'];   // corona / periferia
    const forma = r() < 0.3 ? 'L' : 'rect';
    const plantas = zona === 'pueblo' ? 3 + Math.floor(r() * 3) : 4 + Math.floor(r() * 7);
    const P = {
      seed, zona, forma, plantas,
      ancho: Math.round(entre(r, 14, 32)), fondo: Math.round(entre(r, 10, 16)), alaL: Math.round(entre(r, 8, 14)),
      fachada: elige(r, gamas), zocalo: r() < 0.55 ? elige(r, ['piedra', 'granito', 'aplacado oscuro']) : 'ninguno',
      ventana: elige(r, ['vertical', 'cuadrada', 'apaisada', 'vertical']), modulo: entre(r, 3.0, 3.8),
      carpinteria: elige(r, CARPINTERIA), persiana: elige(r, PERSIANA),
      balcon: elige(r, ['sueltos', 'corrido', 'tendedero', 'ninguno', 'sueltos', 'terrazas']), barandilla: elige(r, ['forja', 'obra', 'cristal', 'forja']),
      bajo: elige(r, ['comercios', 'granLocal', 'portal', 'mixto', 'persianas', 'granLocal', 'portal']), azotea: elige(r, AZOTEAS),
      aire: r() < 0.6, macetas: r() < 0.5, desgaste: elige(r, ['limpia', 'limpia', 'manchas', 'desconchada']), cornisa: r() < 0.7,
      semillaFachada: Math.floor(r() * 1e9)
    };
    if (lujo) Object.assign(P, { forma: r() < 0.5 ? 'L' : 'rect', plantas: 4 + Math.floor(r() * 5), balcon: elige(r, ['terrazas', 'corrido', 'terrazas']), barandilla: elige(r, ['cristal', 'cristal', 'forja']),
      bajo: 'casa', hBajo: 4.0, reja: false, puertaCol: elige(r, [0x3b2a1e, 0x2b2b2b, 0x5b3a22]), recercado: 0xd8d2c4, azotea: elige(r, ['atico', 'atico', 'antepecho']), desgaste: 'limpia', aire: r() < 0.2, macetas: true, carpinteria: elige(r, [0x3d3f42, 0x8f9499, 0xf2f2ee]), persiana: elige(r, [0x9aa0a4, 0xe8e4d8]), ventana: elige(r, ['grande', 'vertical']), zocalo: 'granito', cornisa: true });
    if (extra) Object.assign(P, extra);   // p. ej. { rotulo: 'BAR' } desde el reparto de Catastro y OSM
    return P;
  }

  /* ---------- textura de una fachada (canvas) ---------- */
  function texturaFachada(p, ancho, alto, conBajo, semilla, principal) {
    if (principal === undefined) principal = true;
    const r = rng(semilla), W = Math.max(64, Math.min(2048, Math.round(ancho * PXM))), H = Math.max(64, Math.min(2048, Math.round(alto * PXM))), sx = W / ancho, sy = H / alto;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), F = FACHADAS[p.fachada];
    // muro
    g.fillStyle = hex(F.base); g.fillRect(0, 0, W, H);
    if (F.tipo === 'ladrillo') { const fh = 0.075 * sy, fw = 0.25 * sx; g.globalAlpha = 0.25;
      for (let y = 0, k = 0; y < H; y += fh, k++) { g.fillStyle = hex(F.junta); g.fillRect(0, y, W, Math.max(1, fh * 0.15)); for (let x = (k % 2) * fw / 2; x < W; x += fw) g.fillRect(x, y, Math.max(1, fw * 0.05), fh); }
      g.globalAlpha = 1; for (let n = 0; n < W * H / 220; n++) { g.fillStyle = hex(mezcla(F.base, r() < 0.5 ? 0x5a2a1a : 0xd8a080, r() * 0.25)); g.fillRect(r() * W, r() * H, fw * 0.9, fh * 0.8); } }
    else if (F.tipo === 'aplacado') { g.strokeStyle = 'rgba(80,70,60,.25)'; for (let y = 0; y < H; y += 0.6 * sy) for (let x = (Math.round(y / (0.6 * sy)) % 2) * 0.6 * sx; x < W; x += 1.2 * sx) g.strokeRect(x, y, 1.2 * sx, 0.6 * sy); }
    else if (F.tipo === 'sillar') { g.fillStyle = hex(F.junta); g.fillRect(0, 0, W, H);
      for (let y = 0, k = 0; y < H; k++) { const fh = entre(r, 0.36, 0.52) * sy; for (let x = -(k % 2) * 0.4 * sx; x < W;) { const fw = entre(r, 0.55, 1.1) * sx;
          g.fillStyle = hex(mezcla(F.base, r() < 0.5 ? 0x6a6052 : 0xf2ead8, r() * 0.22)); g.fillRect(x + 1.5, y + 1.5, fw - 3, fh - 3); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x + 1.5, y + fh - 4, fw - 3, 2.5); x += fw; } y += fh; } }
    else if (F.tipo === 'piedra') { g.fillStyle = hex(F.junta || 0x5a554c); g.fillRect(0, 0, W, H);
      for (let y = 0; y < H;) { const fh = (F.fina ? entre(r, 0.08, 0.16) : entre(r, 0.22, 0.42)) * sy; for (let x = -r() * 0.5 * sx; x < W;) { const fw = (F.fina ? entre(r, 0.3, 0.7) : entre(r, 0.3, 0.75)) * sx;
          g.fillStyle = hex(mezcla(F.base, r() < 0.5 ? 0x3a3630 : 0xe0d8c8, r() * 0.35)); g.beginPath(); g.ellipse(x + fw / 2, y + fh / 2, Math.max(0.5, fw / 2 - 1.5), Math.max(0.5, fh / 2 - 1.2), (r() - 0.5) * 0.15, 0, 7); g.fill(); x += fw; } y += fh; } }
    else { for (let n = 0; n < W * H / 60; n++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`; g.fillRect(r() * W, r() * H, 2 + r() * 4, 2 + r() * 4); } }
    if (p.musgo) for (let n = 0; n < W * H / 900; n++) { g.fillStyle = `rgba(${70 + r() * 30 | 0},${95 + r() * 30 | 0},${40 + r() * 20 | 0},${0.18 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * W, H * (0.45 + 0.55 * Math.pow(r(), 0.6)), 3 + r() * 10, 2 + r() * 5, r() * 3, 0, 7); g.fill(); }
    if (p.desgaste !== 'limpia') { for (let n = 0; n < 6 + r() * 10; n++) { const x = r() * W, y = r() * H * 0.7, gr = g.createLinearGradient(x, y, x, y + H * 0.3);
        gr.addColorStop(0, 'rgba(60,55,45,0.22)'); gr.addColorStop(1, 'rgba(60,55,45,0)'); g.fillStyle = gr; g.fillRect(x - 6, y, 10 + r() * 20, H * 0.3); }
      if (p.desgaste === 'desconchada') for (let n = 0; n < 18; n++) { g.fillStyle = 'rgba(140,130,115,.28)'; g.beginPath(); g.ellipse(r() * W, H * (0.6 + 0.4 * r()), 2 + r() * 6, 1.5 + r() * 4, r() * 3, 0, 7); g.fill(); } }
    const bajo = conBajo ? (p.hBajo || 3.6) : 0, hp = p.hp || 2.9, nP = Math.round((alto - bajo) / hp);
    // zócalo
    if (conBajo && p.zocalo !== 'ninguno') { g.fillStyle = p.zocalo === 'granito' ? '#9b9a95' : p.zocalo === 'piedra' ? '#a39580' : '#55524e'; g.fillRect(0, H - 0.9 * sy, W, 0.9 * sy); }
    // ventanas por planta
    const nV = Math.max(1, Math.round(ancho / p.modulo)), paso = ancho / nV;
    const [vw, vh] = p.ventana === 'vertical' ? [1.0, 1.55] : p.ventana === 'apaisada' ? [1.8, 1.15] : p.ventana === 'pequeña' ? [0.8, 1.0] : p.ventana === 'grande' ? [2.4, 1.6] : [1.25, 1.25];
    const ventanas = [];   // para balcones y aires en 3D
    for (let f = 0; f < (p.sinHuecos ? 0 : nP); f++) { const y0 = alto - (f + 1) * hp;   // base de la planta f contada desde arriba
      for (let i = 0; i < nV; i++) { const cx = (i + 0.5) * paso, esBalcon = p.balcon !== 'ninguno' && (p.balcon !== 'sueltos' || i % 2 === 0) && (p.balcon !== 'terrazas' || i % 3 === 1);
        const w = esBalcon ? Math.min(paso * 0.6, 1.1) : Math.min(vw, paso * 0.8), h = esBalcon ? 2.15 : vh, yv = esBalcon ? y0 + 0.12 : y0 + Math.min(0.95, hp - vh - 0.35);
        const X = (cx - w / 2) * sx, Y = (alto - (yv + h)) * sy;
        // hueco, cristal y persiana a una altura distinta en cada ventana
        if (p.recercado != null) { g.fillStyle = hex(p.recercado); g.fillRect(X - 0.18 * sx, Y - 0.2 * sy, w * sx + 0.36 * sx, h * sy + 0.32 * sy); }
        g.fillStyle = hex(p.carpinteria); g.fillRect(X - 2, Y - 2, w * sx + 4, h * sy + 4);
        const cr = g.createLinearGradient(X, Y, X + w * sx, Y + h * sy); cr.addColorStop(0, '#2c3a46'); cr.addColorStop(1, '#5d7180'); g.fillStyle = cr; g.fillRect(X, Y, w * sx, h * sy);
        const baja = p.contra ? 0 : r() < 0.15 ? 1 : r() * 0.75; g.fillStyle = hex(p.persiana); g.fillRect(X, Y, w * sx, h * sy * baja);
        g.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = Y; yy < Y + h * sy * baja; yy += 3) g.fillRect(X, yy, w * sx, 1);
        if (p.contra) { const ab = r(); if (ab < 0.3) { g.fillStyle = hex(p.persiana); g.fillRect(X, Y, w * sx, h * sy); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + w * sx / 2 - 1, Y, 2, h * sy); } else { g.fillStyle = hex(p.persiana); g.fillRect(X - w * sx / 2 - 2, Y, w * sx / 2, h * sy); g.fillRect(X + w * sx + 2, Y, w * sx / 2, h * sy); } }
        g.fillStyle = hex(p.carpinteria); g.fillRect(X + w * sx / 2 - 1, Y + h * sy * baja, 2, h * sy * (1 - baja));
        if (!esBalcon) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X - 3, Y + h * sy, w * sx + 6, 3); }   // vierteaguas
        ventanas.push({ planta: nP - f, x: cx, y: yv, w, h, balcon: esBalcon }); } }
    // planta baja
    const locales = [];
    if (p.sinHuecos) { } else
    if (conBajo && p.bajo === 'granLocal' && principal && ancho > 9) {   // un solo local grande con cristalera y rótulo corrido
      const izq = r() < 0.5, pw = 2.6, x0 = izq ? 0.4 : ancho - pw - 0.4, PX = x0 * sx, PY = H - 3.1 * sy;
      g.fillStyle = '#3b2a1e'; g.fillRect(PX + 0.4 * sx, PY + 0.3 * sy, (pw - 0.8) * sx, 2.8 * sy); g.fillStyle = '#7d93a3'; g.fillRect(PX + 0.55 * sx, PY + 0.5 * sy, (pw - 1.1) * sx, 1.6 * sy);
      const L0 = izq ? pw + 0.6 : 0.4, L1 = izq ? ancho - 0.4 : ancho - pw - 0.6, LX = L0 * sx, LW = (L1 - L0) * sx, LY = H - 3.3 * sy;
      const T = elige(r, [['BANCO', '#0b4f8a', '#fff'], ['CLÍNICA DENTAL', '#ffffff', '#1a8fb0'], ['MODA', '#111111', '#f0f0f0'], ['SUPERMERCADO', '#d32f2f', '#fff'], ['GIMNASIO', '#222', '#f5c400'], ['ÓPTICA', '#ffffff', '#333'], ['SEGUROS', '#ffffff', '#c0392b'], ['ACADEMIA', '#2e7d32', '#fff'], ['FARMACIA', '#ffffff', '#2e9d4a'], ['CONCESIONARIO', '#1c1c1c', '#c9c9c9'], ['RESTAURANTE', '#5a2d14', '#f3d9a4']]);
      g.fillStyle = T[1]; g.fillRect(LX, LY, LW, 0.65 * sy); g.fillStyle = T[2]; g.font = `bold ${Math.round(0.42 * sy)}px Arial`; g.textAlign = 'center'; g.fillText(T[0], LX + LW / 2, LY + 0.5 * sy, LW - 10); g.textAlign = 'left';
      const vg = g.createLinearGradient(0, LY + 0.7 * sy, 0, H); vg.addColorStop(0, '#34495a'); vg.addColorStop(1, '#6e8798'); g.fillStyle = vg; g.fillRect(LX, LY + 0.7 * sy, LW, 2.6 * sy);
      g.fillStyle = 'rgba(255,245,220,.22)'; g.fillRect(LX + 3, LY + 0.8 * sy, LW - 6, 2.4 * sy);
      g.fillStyle = '#2a2d30'; for (let x = LX; x <= LX + LW + 1; x += Math.max(1.6 * sx, LW / Math.round(LW / (2.2 * sx)))) g.fillRect(Math.min(x, LX + LW - 3), LY + 0.7 * sy, 3, 2.6 * sy);
    } else
    if (conBajo) { const casa = p.bajo === 'casa', nL = Math.max(1, Math.round(ancho / (casa ? 3 : 5.5))), pl = ancho / nL, portal = principal && !p.sinPuerta ? Math.floor(r() * nL) : -1, hb = bajo;
      for (let i = 0; i < nL; i++) { const x0 = i * pl + 0.4, w = pl - 0.8, X = x0 * sx; let Y = H - 3.1 * sy;
        let tipo = i === portal ? (casa ? 'puerta' : 'portal') : (p.bajo === 'granLocal' && principal) ? 'comercio' : casa ? (principal && p.porton && i === (portal + 1) % nL ? 'porton' : 'ventanaBaja') : !principal ? elige(r, ['ventanaBaja', 'persiana', 'liso']) : p.bajo === 'comercios' ? 'comercio' : p.bajo === 'persianas' ? (r() < 0.6 ? 'persiana' : 'comercio') : p.bajo === 'portal' ? (r() < 0.5 ? 'ventanaBaja' : 'persiana') : elige(r, ['comercio', 'persiana', 'comercio', 'ventanaBaja']);
        if (tipo === 'liso') { }
        else if (tipo === 'puerta') { const pw = Math.min(1.2, w * 0.6) * sx, PX = X + (w * sx - pw) / 2, PY = H - 2.3 * sy; if (p.recercado != null) { g.fillStyle = hex(p.recercado); g.fillRect(PX - 0.2 * sx, PY - 0.25 * sy, pw + 0.4 * sx, 2.3 * sy + 0.25 * sy); } g.fillStyle = hex(p.puertaCol || 0x5b3a22); g.fillRect(PX, PY, pw, 2.3 * sy); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(PX + 4, PY + 4, pw / 2 - 6, 2.3 * sy - 8); g.strokeRect(PX + pw / 2 + 2, PY + 4, pw / 2 - 6, 2.3 * sy - 8); g.fillStyle = '#c9a43c'; g.fillRect(PX + pw * 0.45, PY + 1.1 * sy, 3, 3); }
        else if (tipo === 'porton') { const pw = Math.min(2.8, w * 0.9) * sx, PX = X + (w * sx - pw) / 2, PY = H - 2.6 * sy; g.fillStyle = hex(mezcla(p.puertaCol || 0x5b3a22, 0x000000, 0.15)); g.fillRect(PX, PY, pw, 2.6 * sy); g.fillStyle = 'rgba(0,0,0,.25)'; for (let xx = PX; xx < PX + pw; xx += 0.15 * sx) g.fillRect(xx, PY, 1, 2.6 * sy); }
        else if (tipo === 'portal') { g.fillStyle = '#3b2a1e'; g.fillRect(X + w * sx * 0.3, Y, w * sx * 0.4, 2.7 * sy); g.fillStyle = '#7d93a3'; g.fillRect(X + w * sx * 0.34, Y + 0.2 * sy, w * sx * 0.32, 1.6 * sy); g.fillStyle = '#c9a43c'; g.fillRect(X + w * sx * 0.3, Y - 0.25 * sy, w * sx * 0.4, 0.18 * sy); }
        else if (tipo === 'persiana') { g.fillStyle = '#8d9296'; g.fillRect(X, Y, w * sx, 2.8 * sy); g.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = Y; yy < Y + 2.8 * sy; yy += 4) g.fillRect(X, yy, w * sx, 1);
          if (r() < 0.5) { g.fillStyle = elige(r, ['#c0392b', '#2c3e50', '#16a085', '#8e44ad']); g.font = `bold ${Math.round(0.5 * sy)}px Arial`; g.fillText(elige(r, ['SE ALQUILA', 'Ж', '☆', 'VENTA']), X + 6, Y + 1.4 * sy); } }
        else if (tipo === 'ventanaBaja') { const Yb = casa ? H - (hb - 0.8) * sy : Y; if (p.recercado != null) { g.fillStyle = hex(p.recercado); g.fillRect(X + w * sx * 0.2 - 0.15 * sx, Yb + 0.75 * sy, w * sx * 0.6 + 0.3 * sx, 1.7 * sy); } g.fillStyle = hex(p.carpinteria); g.fillRect(X + w * sx * 0.2, Yb + 0.9 * sy, w * sx * 0.6, 1.4 * sy); g.fillStyle = '#3a4955'; g.fillRect(X + w * sx * 0.22, Yb + 0.95 * sy, w * sx * 0.56, 1.3 * sy); const Y2 = Y; Y = Yb;
          g.strokeStyle = '#222'; g.lineWidth = 2; if (p.reja !== false) for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(X + w * sx * (0.2 + 0.12 * k), Y + 0.9 * sy); g.lineTo(X + w * sx * (0.2 + 0.12 * k), Y + 2.3 * sy); g.stroke(); } Y = Y2; }   // reja
        else { const forz = p.rotulo && !p._rotuloPuesto && principal, col = forz && /FARMACIA/.test(p.rotulo) ? 0x2e9d4a : elige(r, TOLDO), nom = forz ? p.rotulo : elige(r, RÓTULOS); if (forz) p._rotuloPuesto = true; g.fillStyle = '#25303a'; g.fillRect(X, Y + 0.6 * sy, w * sx, 2.4 * sy); g.fillStyle = 'rgba(255,240,200,.25)'; g.fillRect(X + 4, Y + 0.7 * sy, w * sx - 8, 2.2 * sy);
          g.fillStyle = hex(col); g.fillRect(X, Y, w * sx, 0.55 * sy); g.fillStyle = '#fff'; g.font = `bold ${Math.round(0.38 * sy)}px Arial`; g.textAlign = 'center'; g.fillText(nom, X + w * sx / 2, Y + 0.42 * sy, w * sx - 6); g.textAlign = 'left';
          locales.push({ x: x0 + w / 2, w, toldo: r() < 0.25 ? col : null }); } } }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return { t, ventanas, locales, nP };
  }

  /* ---------- piezas 3D ---------- */
  const caja = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  let _forja = null;
  function texForja() { if (_forja) return _forja; const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.clearRect(0, 0, 64, 64); g.fillStyle = '#2b2b2b';
    for (let x = 2; x < 64; x += 16) g.fillRect(x, 0, 3, 64); g.fillRect(0, 56, 64, 4); g.strokeStyle = '#2b2b2b'; g.lineWidth = 2; for (let x = 10; x < 64; x += 16) { g.beginPath(); g.arc(x, 10, 5, 0, 7); g.stroke(); }
    _forja = new THREE.CanvasTexture(c); _forja.wrapS = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) _forja.colorSpace = THREE.SRGBColorSpace; return _forja; }
  function barandilla(p, largo, mats) { const g = new THREE.Group();
    if (p.barandilla === 'obra') g.add(caja(largo, 1.0, 0.12, mats.muro, 0, 0.5, 0));
    else if (p.barandilla === 'cristal') { g.add(caja(largo, 1.0, 0.03, mats.cristal, 0, 0.5, 0)); g.add(caja(largo, 0.05, 0.06, mats.metal, 0, 1.02, 0)); }
    else { g.add(caja(largo, 0.05, 0.05, mats.forja, 0, 1.0, 0)); const t = texForja().clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(largo / 0.56)), 1);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(largo, 1.0), new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); pl.position.y = 0.5; g.add(pl); }
    return g; }

  /* una fachada plana con su textura, y lo que sobresale (balcones, toldos, aires) */
  function fachada(p, ancho, alto, semilla, mats, r, principal) {
    const G2 = new THREE.Group(), tx = texturaFachada(p, ancho, alto, p.conBajo !== false, semilla, principal !== false);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshLambertMaterial({ map: tx.t })); pl.position.set(0, alto / 2, 0); pl.receiveShadow = true; G2.add(pl);
    const filas = {}; for (const v of tx.ventanas) (filas[v.planta] = filas[v.planta] || []).push(v);
    for (const k in filas) { const L = filas[k], hayB = L.filter(v => v.balcon);
      if (!hayB.length) continue;
      if (p.balcon === 'corrido') { const y = L[0].y; G2.add(caja(ancho - 0.6, 0.18, 1.0, mats.losa, 0, y - 0.09, 0.5)); const b = barandilla(p, ancho - 0.6, mats); b.position.set(0, y, 1.0); G2.add(b); }
      else for (const v of hayB) { const lw = p.balcon === 'terrazas' ? v.w + 2.2 : v.w + 0.8, dp = p.balcon === 'terrazas' ? 1.4 : 0.8, x = v.x - ancho / 2;
        if (p.balcon === 'tendedero') { const tw = v.w + 0.5; G2.add(caja(tw, 0.12, 0.6, mats.losa, x, v.y - 0.06, 0.3)); G2.add(caja(tw, 1.0, 0.6, mats.muro, x, v.y + 0.5, 0.3)); G2.add(caja(tw - 0.1, 1.15, 0.5, mats.cristal, x, v.y + 1.58, 0.3)); G2.add(caja(tw, 0.08, 0.6, mats.losa, x, v.y + 2.2, 0.3)); continue; }
        G2.add(caja(lw, 0.16, dp, mats.losa, x, v.y - 0.08, dp / 2)); const b = barandilla(p, lw, mats); b.position.set(x, v.y, dp); G2.add(b);
        if (p.macetas && r() < 0.4) G2.add(caja(0.4, 0.3, 0.3, mats.maceta, x + lw / 2 - 0.4, v.y + 0.15, dp - 0.3)); } }
    if (p.aire) for (const v of tx.ventanas) if (!v.balcon && r() < 0.25) G2.add(caja(0.8, 0.55, 0.3, mats.aire, v.x - ancho / 2 + (r() < 0.5 ? -1 : 1) * (v.w / 2 + 0.5), v.y + 0.2, 0.15));
    for (const l of tx.locales) if (l.toldo != null) { const m = new THREE.MeshLambertMaterial({ color: l.toldo, side: THREE.DoubleSide }), t = new THREE.Mesh(new THREE.PlaneGeometry(l.w, 1.3), m); t.position.set(l.x - ancho / 2, 3.05, 0.55); t.rotation.x = -1.0; t.castShadow = true; G2.add(t); }
    return G2; }

  /* azoteas: 6 modelos */
  function azotea(p, w, d, mats, r) { const G2 = new THREE.Group(), t = p.azotea;
    const antepecho = (h, mat) => { G2.add(caja(w, h, 0.25, mat, 0, h / 2, d / 2 - 0.12)); G2.add(caja(w, h, 0.25, mat, 0, h / 2, -d / 2 + 0.12)); G2.add(caja(0.25, h, d, mat, w / 2 - 0.12, h / 2, 0)); G2.add(caja(0.25, h, d, mat, -w / 2 + 0.12, h / 2, 0)); };
    const caseton = (cw, cd, ch) => { const x = entre(r, -w / 2 + cw, w / 2 - cw), z = entre(r, -d / 2 + cd, d / 2 - cd); G2.add(caja(cw, ch, cd, mats.muro, x, ch / 2, z)); G2.add(caja(cw + 0.3, 0.15, cd + 0.3, mats.losa, x, ch + 0.07, z)); return [x, z]; };
    if (t === 'antepecho') { G2.add(caja(w, 0.06, d, mats.suelo, 0, 0.03, 0)); antepecho(1.1, mats.muro); caseton(3, 3.5, 2.6); }
    if (t === 'grava') { G2.add(caja(w, 0.06, d, mats.grava, 0, 0.03, 0)); antepecho(0.5, mats.muro); caseton(2.4, 2.4, 3.4);
      for (let k = 0; k < 2 + Math.floor(r() * 3); k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.4, 12), mats.deposito); c.position.set(entre(r, -w / 2 + 1, w / 2 - 1), 0.75, entre(r, -d / 2 + 1, d / 2 - 1)); c.castShadow = true; G2.add(c); } }
    if (t === 'tendederos') { G2.add(caja(w, 0.06, d, mats.suelo, 0, 0.03, 0)); antepecho(1.0, mats.muro); caseton(3, 3, 2.5);
      for (let k = 0; k < 3; k++) { const z = -d / 2 + 2 + k * (d - 4) / 2; G2.add(caja(0.05, 1.6, 0.05, mats.metal, -w / 4, 0.8, z)); G2.add(caja(0.05, 1.6, 0.05, mats.metal, w / 4, 0.8, z));
        for (let q = 0; q < 4; q++) if (r() < 0.6) G2.add(caja(0.7, 0.6, 0.02, new THREE.MeshLambertMaterial({ color: elige(r, [0xffffff, 0x3060c0, 0xc03030, 0xe8d060, 0x60a060]) }), -w / 4 + 0.6 + q * w / 8, 1.25, z)); }
      for (let k = 0; k < 3 + Math.floor(r() * 4); k++) { const x = entre(r, -w / 2 + 1, w / 2 - 1), z = entre(r, -d / 2 + 1, d / 2 - 1); G2.add(caja(0.04, 2.5, 0.04, mats.metal, x, 1.25, z)); G2.add(caja(1.2, 0.03, 0.03, mats.metal, x, 2.3, z)); }
      if (r() < 0.8) { const pa = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, 1.2), mats.antena); pa.rotation.x = 1.2; pa.position.set(w / 2 - 1, 1.3, d / 2 - 1); G2.add(pa); } }
    if (t === 'solares') { G2.add(caja(w, 0.06, d, mats.grava, 0, 0.03, 0)); antepecho(0.6, mats.muro);
      for (let z = -d / 2 + 1.5; z < d / 2 - 1; z += 2.2) for (let x = -w / 2 + 1.5; x < w / 2 - 1.5; x += 1.9) { const s = caja(1.7, 0.05, 1.0, mats.solar, x, 0.7, z); s.rotation.x = -0.6; G2.add(s); G2.add(caja(0.05, 0.6, 0.05, mats.metal, x, 0.3, z + 0.3)); } }
    if (t === 'atico') { const aw = w * entre(r, 0.55, 0.75), ad = d * 0.7; G2.add(caja(w, 0.06, d, mats.suelo, 0, 0.03, 0)); antepecho(1.0, mats.muro);
      const at = new THREE.Group(); at.add(caja(aw, 2.9, ad, mats.muro, 0, 1.45, -d / 2 + ad / 2 + 0.3));
      for (let x = -aw / 2 + 1; x < aw / 2; x += 2.2) at.add(caja(1.4, 2.1, 0.05, mats.cristal, x, 1.2, -d / 2 + ad + 0.33));
      at.add(caja(aw + 0.6, 0.2, ad + 0.6, mats.losa, 0, 3.0, -d / 2 + ad / 2 + 0.3)); G2.add(at);
      const pz = -d / 2 + ad + 1.6; for (let x = -aw / 2; x <= aw / 2; x += aw / 3) G2.add(caja(0.12, 2.4, 0.12, mats.madera, x, 1.2, pz)); for (let x = -aw / 2; x <= aw / 2; x += 0.5) G2.add(caja(0.06, 0.08, 2.2, mats.madera, x, 2.4, pz - 1.0));
      if (r() < 0.8) for (let k = 0; k < 4; k++) G2.add(caja(0.5, 0.5, 0.5, mats.maceta, entre(r, -w / 2 + 1, w / 2 - 1), 0.25, d / 2 - 0.8)); }
    if (t === 'maquinas') { G2.add(caja(w, 0.06, d, mats.grava, 0, 0.03, 0)); for (const [x, z, ww, dd] of [[0, d / 2 - 0.05, w, 0.05], [0, -d / 2 + 0.05, w, 0.05], [w / 2 - 0.05, 0, 0.05, d], [-w / 2 + 0.05, 0, 0.05, d]]) { G2.add(caja(ww, 0.05, dd, mats.metal, x, 1.1, z)); }
      for (let x = -w / 2 + 0.3; x < w / 2; x += 1.5) { G2.add(caja(0.05, 1.1, 0.05, mats.metal, x, 0.55, d / 2 - 0.05)); G2.add(caja(0.05, 1.1, 0.05, mats.metal, x, 0.55, -d / 2 + 0.05)); }
      caseton(2.6, 2.6, 3.0); for (let k = 0; k < 4 + Math.floor(r() * 6); k++) G2.add(caja(1.0, 0.8, 0.5, mats.aire, entre(r, -w / 2 + 1, w / 2 - 1), 0.45, entre(r, -d / 2 + 1, d / 2 - 1)));
      if (r() < 0.6) G2.add(caja(0.6, 0.1, d * 0.6, mats.metal, entre(r, -w / 3, w / 3), 0.6, 0)); }
    if (p.cornisa) { G2.add(caja(w + 0.5, 0.18, 0.4, mats.losa, 0, -0.05, d / 2 + 0.05)); G2.add(caja(w + 0.5, 0.18, 0.4, mats.losa, 0, -0.05, -d / 2 - 0.05)); }
    return G2; }

  /* un cuerpo rectangular: 4 fachadas + azotea */
  function cuerpo(p, w, d, alto, semilla, mats, r, conAzotea) { const G2 = new THREE.Group();
    G2.add(caja(w - 0.02, alto, d - 0.02, mats.muro, 0, alto / 2, 0));
    const lados = [[w, 0, d / 2, 0], [w, 0, -d / 2, Math.PI], [d, w / 2, 0, Math.PI / 2], [d, -w / 2, 0, -Math.PI / 2]];
    lados.forEach(([largo, x, z, rot], i) => { const f = fachada(p, largo, alto, semilla + i * 101, mats, r, i === 0); f.position.set(x, 0, z); f.rotation.y = rot; f.position.add(new THREE.Vector3(Math.sin(rot) * 0.01, 0, Math.cos(rot) * 0.01)); G2.add(f); });
    if (conAzotea) { const a = azotea(p, w, d, mats, r); a.position.y = alto; G2.add(a); }
    return G2; }

  function materiales(p) { const F = FACHADAS[p.fachada], L = c => new THREE.MeshLambertMaterial({ color: c });
    return { muro: L(F.base), losa: L(0xd8d4cc), suelo: L(0xb8a690), grava: L(0x9d978c), metal: L(0x9aa0a6), forja: L(0x2b2b2b), cristal: new THREE.MeshLambertMaterial({ color: 0x9fc3d6, transparent: true, opacity: 0.45 }),
      cristalMate: new THREE.MeshLambertMaterial({ color: 0xdfe6e8, transparent: true, opacity: 0.85 }), deposito: L(0xd8d8d0), antena: L(0xe8e8e8), solar: L(0x1d2c4a), madera: L(0x7a5230), maceta: L(0xb5643c), aire: L(0xe9ecee) }; }

  /* ---------- bloque completo ---------- */
  function bloque(seed, zona, extra) {
    const p = paramsBloque(seed, zona, extra && extra.rotulo ? Object.assign({ bajo: 'comercios' }, extra) : extra), r = rng(p.semillaFachada), mats = materiales(p), alto = 3.6 + 2.9 * (p.plantas - 1), G2 = new THREE.Group();
    G2.add(cuerpo(p, p.ancho, p.fondo, alto, p.semillaFachada, mats, r, true));
    if (p.forma === 'L') { const ala = cuerpo(p, p.fondo, p.alaL + p.fondo, alto, p.semillaFachada + 7, mats, r, true); ala.position.set(-p.ancho / 2 + p.fondo / 2, 0, -(p.alaL) / 2 - p.fondo / 2 + 0.01); G2.add(ala); }
    G2.userData = { params: p, alto };
    return G2; }

  const CATEGORIAS = [];
  CATEGORIAS.push({ id: 'bloques', nombre: 'Bloques de pisos', desc: 'Bloques de 3 a 10 plantas con 6 azoteas, 9 fachadas, balcones, bajos comerciales y desgaste.',
    zonas: [['corona', 'Corona de Madrid / periferia'], ['centro', 'Centro de ciudad'], ['pueblo', 'Pueblo grande'], ['lujo', 'Zonas de lujo (aplacado, terrazas, portería)']], separacion: 52, crear: bloque,
    etiquetas: { zona: 'Zona', forma: 'Planta', plantas: 'Plantas', ancho: 'Fachada (m)', fondo: 'Fondo (m)', alaL: 'Ala de la L (m)', fachada: 'Fachada', zocalo: 'Zócalo', ventana: 'Ventanas', modulo: 'Paso de ventanas (m)', carpinteria: null, persiana: null, balcon: 'Balcones', barandilla: 'Barandilla', bajo: 'Planta baja', azotea: 'Azotea', aire: 'Aires en fachada', macetas: 'Macetas', desgaste: 'Estado', cornisa: 'Cornisa' },
    textos: { bajo: { comercios: 'varios comercios', granLocal: 'un local grande con cristalera', portal: 'solo viviendas (portal y ventanas)', mixto: 'mixto', persianas: 'locales cerrados' }, azotea: AZ_NOMBRE, forma: { rect: 'rectangular', L: 'en L' }, aire: { true: 'sí', false: 'no' }, macetas: { true: 'sí', false: 'no' }, cornisa: { true: 'sí', false: 'no' },
      fachada: { ladrilloRojo: 'ladrillo rojo', ladrilloOcre: 'ladrillo ocre', ladrilloVisto: 'ladrillo visto', revocoBlanco: 'revoco blanco', revocoCrema: 'revoco crema', revocoOcre: 'revoco ocre', revocoGris: 'revoco gris', revocoSalmon: 'revoco salmón', aplacado: 'aplacado de piedra' } } });
  G.EdificiosGen = { bloque, paramsBloque, AZOTEAS, AZ_NOMBRE, FACHADAS, CATEGORIAS, util: { rng, elige, entre, hex, mezcla, caja, barandilla, PXM, texturaFachada, fachada, cuerpo, azotea, materiales, FACHADAS, CARPINTERIA, PERSIANA, TOLDO, RÓTULOS } };
})(typeof window !== 'undefined' ? window : globalThis);
/* Tejados inclinados: teja árabe, pizarra y chapa, a dos o cuatro aguas, con alero. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, entre, hex, mezcla } = U;
  const cacheTex = {};
  /* textura de cubierta (2 m × 2 m por repetición) */
  function texCubierta(tipo, semilla) {
    const k = tipo + ':' + (semilla % 6); if (cacheTex[k]) return cacheTex[k];
    const r = rng(semilla % 6 * 31 + tipo.length), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    if (tipo === 'teja' || tipo === 'tejaVieja' || tipo === 'tejaClara') {
      const base = tipo === 'tejaClara' ? [0xd3a58a, 0xc89a80, 0xdcb39a, 0xbf8f74] : tipo === 'teja' ? [0xb5582f, 0xa94e2a, 0xc0683a, 0x9e4a2c] : [0x8a5a3c, 0x7d5539, 0x96684a, 0x6f5a45];
      g.fillStyle = '#4a2a1a'; g.fillRect(0, 0, 256, 256);
      for (let y = -20; y < 256; y += 32) for (let x = 0; x < 256; x += 16) { const col = base[Math.floor(r() * base.length)], gr = g.createLinearGradient(x, 0, x + 16, 0);
        gr.addColorStop(0, hex(mezcla(col, 0x000000, 0.35))); gr.addColorStop(0.5, hex(mezcla(col, 0xffffff, 0.12))); gr.addColorStop(1, hex(mezcla(col, 0x000000, 0.35)));
        g.fillStyle = gr; g.fillRect(x + 1, y, 14, 36); if (tipo === 'tejaVieja' && r() < 0.25) { g.fillStyle = 'rgba(120,130,70,.45)'; g.fillRect(x + 2, y + 10 + r() * 15, 10, 6); } }
    } else if (tipo === 'pizarra') {
      g.fillStyle = '#25272a'; g.fillRect(0, 0, 256, 256);
      for (let y = 0, k = 0; y < 256; y += 16, k++) for (let x = (k % 2) * 12; x < 256 + 24; x += 24) { g.fillStyle = hex(mezcla(0x4a4e54, r() < 0.5 ? 0x2a2c30 : 0x6a6e74, r() * 0.5)); g.fillRect(x - 11, y, 22, 15); }
    } else if (tipo === 'chapa' || tipo === 'chapaBlanca' || tipo === 'chapaVerde' || tipo === 'chapaRoja' || tipo === 'fibrocemento') {
      const col = { chapa: 0x9aa1a6, chapaBlanca: 0xdfe2e2, chapaVerde: 0x5e7d62, chapaRoja: 0x9a3d33, fibrocemento: 0xa8a69c }[tipo];
      g.fillStyle = hex(col); g.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgba(0,0,0,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(x, 0, 8, 256); }
      if (tipo === 'fibrocemento') for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,90,70' : '200,190,150'},.15)`; g.fillRect(r() * 256, r() * 256, 20 + r() * 40, 10 + r() * 30); }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return cacheTex[k] = t;
  }

  /* geometría: forma 'dos' (cumbrera a lo largo de x), 'cuatro' (a cuatro aguas), 'una' (a un agua hacia +z), 'curva' (bóveda de nave) */
  function geoTejado(w, d, h, forma, vuelo) {
    const W = w / 2 + vuelo, D = d / 2 + vuelo, P = [], UV = [];
    const tri = (a, b, c) => { for (const v of [a, b, c]) P.push(v[0], v[1], v[2]); };
    const uvTri = (a, b, c, eje) => { for (const v of [a, b, c]) UV.push(eje === 'x' ? v[0] / 2 : v[2] / 2, eje === 'x' ? Math.hypot(v[2], v[1]) / 2 : Math.hypot(v[0], v[1]) / 2); };
    const quad = (a, b, c, e, eje) => { tri(a, b, c); uvTri(a, b, c, eje); tri(a, c, e); uvTri(a, c, e, eje); };
    if (forma === 'dos') { const hh = h * D / (d / 2);
      quad([-W, 0, D], [W, 0, D], [W, hh, 0], [-W, hh, 0], 'x'); quad([W, 0, -D], [-W, 0, -D], [-W, hh, 0], [W, hh, 0], 'x'); }
    else if (forma === 'una') { const hh = h * (2 * D) / d;
      quad([-W, 0, D], [W, 0, D], [W, hh, -D], [-W, hh, -D], 'x'); }
    else if (forma === 'curva') { const n = 10, hh = h * D / (d / 2);
      for (let i = 0; i < n; i++) { const a0 = i / n, a1 = (i + 1) / n, z0 = D - 2 * D * a0, z1 = D - 2 * D * a1, y0 = hh * Math.sin(Math.PI * a0), y1 = hh * Math.sin(Math.PI * a1);
        tri([-W, y0, z0], [W, y0, z0], [W, y1, z1]); tri([-W, y0, z0], [W, y1, z1], [-W, y1, z1]); for (const v of [[-W, z0], [W, z0], [W, z1], [-W, z0], [W, z1], [-W, z1]]) UV.push(v[0] / 2, (D - v[1]) / 2); } }
    else { const hh = h * D / (d / 2), L = Math.max(0, W - D);   // cuatro aguas
      quad([-W, 0, D], [W, 0, D], [L, hh, 0], [-L, hh, 0], 'x'); quad([W, 0, -D], [-W, 0, -D], [-L, hh, 0], [L, hh, 0], 'x');
      tri([W, 0, D], [W, 0, -D], [L, hh, 0]); uvTri([W, 0, D], [W, 0, -D], [L, hh, 0], 'z'); tri([-W, 0, -D], [-W, 0, D], [-L, hh, 0]); uvTri([-W, 0, -D], [-W, 0, D], [-L, hh, 0], 'z'); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.computeVertexNormals(); return geo;
  }
  /* hastiales (triángulos de muro bajo un tejado a dos aguas) */
  function hastiales(w, d, h, mat, forma) { const g = new THREE.Group(), P = [];
    if (forma === 'dos' || forma === 'curva') for (const s of [1, -1]) { const x = s * w / 2; P.push(x, 0, d / 2, x, 0, -d / 2, x, h, 0); }
    if (forma === 'una') { const hh = h; for (const s of [1, -1]) { const x = s * w / 2; P.push(x, 0, d / 2, x, 0, -d / 2, x, hh, -d / 2); } }
    if (P.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat.clone()); m.material.side = THREE.DoubleSide; m.castShadow = true; g.add(m); }
    return g; }
  function tejado(o) {   // {w,d,h,forma,vuelo,tipo,semilla,muro}
    const G = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ map: texCubierta(o.tipo, o.semilla || 1), side: THREE.DoubleSide });
    const m = new THREE.Mesh(geoTejado(o.w, o.d, o.h, o.forma, o.vuelo == null ? 0.4 : o.vuelo), mat); m.castShadow = m.receiveShadow = true; G.add(m);
    if (o.muro) G.add(hastiales(o.w, o.d, o.h, o.muro, o.forma));
    return G; }
  function chimenea(x, z, h, mat, tapa) { const g = new THREE.Group(); g.add(U.caja(0.6, h, 0.6, mat, x, h / 2, z)); g.add(U.caja(0.8, 0.12, 0.8, tapa || mat, x, h + 0.06, z)); return g; }
  Object.assign(U, { texCubierta, geoTejado, tejado, hastiales, chimenea });
})(window.EdificiosGen);
/* Casas de pueblo: sierra (granito), campiña (encalada), arquitectura negra (pizarra), ladrillo. Sueltas, en hilera o con corral. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, elige, entre, caja } = U;
  const ZONAS = {
    sierra: { fach: ['granito', 'granito', 'granitoDorado', 'revocoBlanco', 'revocoCrema'], cub: ['teja', 'tejaVieja', 'tejaVieja'], rec: [0xb9b3a6, 0xa9a397], zoc: ['granito', 'ninguno'], plantas: [1, 2, 2] },
    campina: { fach: ['encalado', 'encalado', 'revocoOcre', 'revocoCrema', 'adobe', 'calizaTosca'], cub: ['teja', 'tejaVieja'], rec: [0xd6c9a8, null, null], zoc: ['gris', 'azulete', 'ocre', 'ninguno'], plantas: [1, 1, 2] },
    negra: { fach: ['pizarraMamp', 'pizarraMamp', 'cuarcita'], cub: ['pizarra'], rec: [0x8c8678, null], zoc: ['ninguno'], plantas: [1, 2] },
    caliza: { fach: ['calizaTosca', 'calizaTosca', 'sillarCaliza', 'sillarOcre', 'revocoCrema', 'revocoOcre'], cub: ['teja', 'tejaVieja', 'tejaVieja'], rec: [0xd8c9a2, 0xcbb68a, null], zoc: ['ninguno', 'ninguno'], plantas: [1, 2, 2, 3] },
    ladrillo: { fach: ['ladrilloVisto', 'ladrilloRojo', 'revocoBlanco', 'revocoSalmon', 'ladrilloOcre'], cub: ['teja', 'teja', 'tejaVieja'], rec: [0xe6e0d4, null], zoc: ['granito', 'ninguno'], plantas: [2, 2, 3] }
  };
  const ZOC = { gris: 0x7a7872, azulete: 0x5d7fa6, ocre: 0xb88a4a };
  const MADERA = [0x5b3a22, 0x6b4a2e, 0x3d5a3a, 0x7a2f2a, 0x2f4f6b, 0x4a3426];

  function params(seed, zona) { const r = rng(seed * 7919 + 3), Z = ZONAS[zona];
    const fach = elige(r, Z.fach), piedra = U.FACHADAS[fach].tipo === 'piedra';
    return { seed, zona, hilera: r() < 0.35 ? 2 + Math.floor(r() * 3) : 1, plantas: elige(r, Z.plantas), ancho: Math.round(entre(r, 6, 12)), fondo: Math.round(entre(r, 7, 11)),
      fachada: fach, cubierta: elige(r, Z.cub), forma: r() < 0.22 ? 'cuatro' : 'dos', pendiente: entre(r, 0.32, 0.5), vuelo: entre(r, 0.25, 0.6),
      recercado: piedra ? null : elige(r, Z.rec), zocalo: elige(r, Z.zoc), carpinteria: elige(r, [0xf2f2ee, 0x6b4a2e, 0x6b4a2e, 0x3d3f42]), persiana: elige(r, MADERA), contra: r() < 0.55, puertaCol: elige(r, MADERA),
      ventana: elige(r, ['pequeña', 'pequeña', 'vertical', 'cuadrada']), balcon: r() < 0.4 ? 'sueltos' : 'ninguno', barandilla: 'forja', macetas: r() < 0.7, porton: r() < 0.35,
      chimeneas: 1 + Math.floor(r() * 2), corral: zona !== 'ladrillo' && r() < 0.35, caliza: zona === 'caliza', desgaste: elige(r, ['limpia', 'manchas', 'desconchada', 'limpia']), aire: r() < 0.15,
      semillaFachada: Math.floor(r() * 1e9) }; }

  function unaCasa(p, ancho, plantas, semilla, r) {
    const q = Object.assign({}, p, { hp: 2.8, hBajo: 2.9, bajo: 'casa', conBajo: true, modulo: entre(r, 2.6, 3.4), cornisa: false, azotea: null, zocalo: ZOC[p.zocalo] ? 'ninguno' : p.zocalo });
    const alto = 2.9 + 2.8 * (plantas - 1), mats = U.materiales(q), G = new THREE.Group();
    G.add(U.cuerpo(q, ancho, p.fondo, alto, semilla, mats, r, false));
    if (p.zocalo && ZOC[p.zocalo]) for (const [w, x, z, ry] of [[ancho, 0, p.fondo / 2 + 0.03, 0], [ancho, 0, -p.fondo / 2 - 0.03, 0], [p.fondo, ancho / 2 + 0.03, 0, 1], [p.fondo, -ancho / 2 - 0.03, 0, 1]]) { const z1 = caja(w, 0.85, 0.03, new THREE.MeshLambertMaterial({ color: ZOC[p.zocalo] }), x, 0.42, z); if (ry) z1.rotation.y = Math.PI / 2; G.add(z1); }
    const h = p.pendiente * p.fondo / 2, tj = U.tejado({ w: ancho, d: p.fondo, h, forma: p.forma, vuelo: p.vuelo, tipo: p.cubierta, semilla: p.seed, muro: mats.muro }); tj.position.y = alto; G.add(tj);
    for (let k = 0; k < p.chimeneas; k++) { const ch = U.chimenea(entre(r, -ancho / 2 + 1, ancho / 2 - 1), entre(r, -p.fondo / 5, p.fondo / 5), h * 0.7 + 1.0, mats.muro, p.cubierta === 'pizarra' ? mats.forja : mats.losa); ch.position.y = alto + h * 0.3; G.add(ch); }
    return { G, alto }; }

  function casa(seed, zona) {
    const p = params(seed, zona || 'sierra'), r = rng(p.semillaFachada), G = new THREE.Group();
    let x = 0; const partes = [];
    for (let i = 0; i < p.hilera; i++) { const w = i === 0 ? p.ancho : Math.round(entre(r, 5, 10)), pl = i === 0 ? p.plantas : Math.max(1, p.plantas + (r() < 0.4 ? (r() < 0.5 ? -1 : 1) : 0));
      const q = i === 0 ? p : Object.assign({}, p, { fachada: r() < 0.5 ? p.fachada : elige(r, ZONAS[p.zona].fach), persiana: elige(r, MADERA), puertaCol: elige(r, MADERA), contra: r() < 0.55, recercado: p.recercado, porton: r() < 0.3, balcon: r() < 0.4 ? 'sueltos' : 'ninguno' });
      const c = unaCasa(q, w, pl, p.semillaFachada + i * 17, r); c.G.position.x = x + w / 2; c.G.position.z = (r() - 0.5) * 0.4; partes.push(c.G); x += w; }
    partes.forEach(c => { c.position.x -= x / 2; G.add(c); });
    if (p.corral) { const mat = U.materiales(Object.assign({}, p, { fachada: p.zona === 'negra' ? 'pizarraMamp' : 'granito' })).muro, tex = U.texturaFachada(Object.assign({}, p, { fachada: p.zona === 'negra' ? 'pizarraMamp' : 'granito', desgaste: 'limpia' }), 4, 1.6, false, p.seed, false).t;
      tex.wrapS = THREE.RepeatWrapping; const mm = new THREE.MeshLambertMaterial({ map: tex }), fz = p.fondo / 2, cd = entre(r, 6, 10);
      for (const [w, cx, cz, ry] of [[x, 0, -fz - cd, 0], [cd, -x / 2, -fz - cd / 2, 1], [cd, x / 2, -fz - cd / 2, 1]]) { const m = caja(w, 1.6, 0.5, mm, cx, 0.8, cz); if (ry) m.rotation.y = Math.PI / 2; G.add(m); }
      if (r() < 0.6) { const ap = U.tejado({ w: Math.min(5, x * 0.5), d: 3, h: 0.9, forma: 'una', vuelo: 0.2, tipo: p.cubierta, semilla: p.seed + 3 }); const cob = new THREE.Group(); cob.add(caja(Math.min(5, x * 0.5), 2.2, 3, mat, 0, 1.1, 0)); ap.position.y = 2.2; cob.add(ap); cob.position.set(x / 2 - Math.min(5, x * 0.5) / 2 - 0.3, 0, -fz - cd + 1.8); cob.rotation.y = Math.PI; G.add(cob); } }
    G.userData = { params: p }; return G; }

  EG.CATEGORIAS.push({ id: 'casas', nombre: 'Casas de pueblo', desc: 'Casas de 1 a 3 plantas, sueltas o en hilera, con tejado de teja o pizarra, corrales, portones y contraventanas.',
    zonas: [['sierra', 'Sierra (granito)'], ['campina', 'Campiña (encalada)'], ['negra', 'Arquitectura negra (pizarra)'], ['caliza', 'Caliza (Sigüenza, Atienza, Medinaceli)'], ['ladrillo', 'Ladrillo (sur y vegas)']], separacion: 34, crear: casa,
    etiquetas: { zona: 'Zona', hilera: 'Casas en la hilera', plantas: 'Plantas', ancho: 'Fachada (m)', fondo: 'Fondo (m)', fachada: 'Fachada', cubierta: 'Cubierta', forma: 'Tejado', pendiente: null, vuelo: 'Alero (m)', recercado: null, zocalo: 'Zócalo', carpinteria: null, persiana: null, contra: 'Contraventanas', puertaCol: null, ventana: 'Ventanas', balcon: 'Balcones', barandilla: null, macetas: 'Macetas', porton: 'Portón de cochera', chimeneas: 'Chimeneas', corral: 'Corral', desgaste: 'Estado', aire: 'Aire acondicionado' },
    textos: { forma: { dos: 'a dos aguas', cuatro: 'a cuatro aguas' }, cubierta: { teja: 'teja árabe', tejaVieja: 'teja vieja', pizarra: 'pizarra' }, contra: { true: 'sí', false: 'no' }, macetas: { true: 'sí', false: 'no' }, porton: { true: 'sí', false: 'no' }, corral: { true: 'sí', false: 'no' }, aire: { true: 'sí', false: 'no' } } });
})(window.EdificiosGen);
/* Chalets con parcela. Tipo «Ventosilla»: variaciones de la casa de Carlos (piedra, porche de madera en esquina con barandilla negra,
   muro de piedra con puerta negra de dos hojas, garaje y leñera). Además: serrano, moderno, mediterráneo y adosados. Algunas con piscina. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, elige, entre, caja } = U;
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  const M = { madera: L(0x6a4126), negro: L(0x1d1e20), barro: L(0xb76a4d), piedraClara: L(0xe2d8c6), canto: L(0xd6ccb8), blanco: L(0xf1efe9), teja: L(0xb5582f),
    cesped: L(0x6f9a4a), grava: L(0xcdbf9f), agua: new THREE.MeshLambertMaterial({ color: 0x3fa7c9, transparent: true, opacity: 0.9 }), borde: L(0xeeeae0), tronco: L(0x5a4632), verdes: [L(0x3f6b2e), L(0x4d7a34), L(0x365e27)], seto: L(0x45703a), verja: L(0x2b2b2b) };
  function muroTex(fach, w, h, seed) { const t = U.texturaFachada({ fachada: fach, sinHuecos: true, desgaste: 'limpia', zocalo: 'ninguno' }, w, h, false, seed, false).t; return new THREE.MeshLambertMaterial({ map: t }); }
  function arbol(G, x, z, h, rr, k) { G.add(caja(0.28, h * 0.45, 0.28, M.tronco, x, h * 0.225, z)); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 1), M.verdes[k % 3]); c.position.set(x, h * 0.45 + rr * 0.8, z); c.scale.y = 1.15; c.castShadow = true; G.add(c); }
  function barandaNegra(G, x0, z0, x1, z1, y) { const Lg = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(Lg / 0.12), ang = Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const yy of [y + 0.97, y + 0.1]) { const b = caja(Lg, 0.05, 0.05, M.negro, cx, yy, cz); b.rotation.y = -ang; G.add(b); }
    for (let i = 1; i < n; i++) G.add(caja(0.025, 0.87, 0.025, M.negro, x0 + (x1 - x0) * i / n, y + 0.53, z0 + (z1 - z0) * i / n)); }
  function piscina(G, x, z, w, d) { G.add(caja(w + 1.2, 0.12, d + 1.2, M.borde, x, 0.06, z)); G.add(caja(w, 0.08, d, M.agua, x, 0.1, z)); }

  /* la casa de Carlos con variaciones: cuerpo en L que deja un porche en una esquina, todo bajo un tejado a dos aguas */
  function casaVentosilla(p, r) {
    const G = new THREE.Group(), Lx = p.largo, W = p.fondo, yS = 0.6, H0 = 2.75, pw = 5.6, pd = 3.2, s = p.espejo ? -1 : 1;
    const piedra = muroTex(p.piedra, 4, H0, p.seed), crema = U.materiales({ fachada: 'revocoCrema' }).muro;
    const q = { fachada: p.piedra, conBajo: true, bajo: 'casa', hBajo: H0, hp: 2.8, ventana: 'cuadrada', modulo: 3.6, carpinteria: 0x6b4a2e, persiana: 0x6b4a2e, recercado: null, zocalo: 'ninguno', desgaste: 'limpia', sinPuerta: true, reja: true, balcon: 'ninguno' };
    const mats = U.materiales(q);
    const b1 = U.cuerpo(q, Lx - pw, W, H0, p.seed, mats, r, false); b1.position.set(-s * pw / 2, yS, 0); G.add(b1);
    const q2 = Object.assign({}, q, { fachada: 'revocoCrema', sinPuerta: false, ventana: 'apaisada' }), b2 = U.cuerpo(q2, pw, W - pd, H0, p.seed + 5, U.materiales(q2), r, false); b2.position.set(s * (Lx / 2 - pw / 2), yS, -pd / 2); G.add(b2);
    G.add(caja(Lx + 0.16, yS, W + 0.16, M.piedraClara, 0, yS / 2, 0));   // zócalo de piedra clara
    // porche: suelo de barro, postes, vigas, barandilla negra y escalones
    const px = s * (Lx / 2 - pw / 2), pz = W / 2 - pd / 2; G.add(caja(pw, 0.06, pd, M.barro, px, yS + 0.03, pz));
    for (const [dx, dz] of [[pw / 2 - 0.17, pd / 2 - 0.17], [0, pd / 2 - 0.17], [pw / 2 - 0.17, -pd / 2 + 0.2], [-pw / 2 + 0.17, pd / 2 - 0.17]]) G.add(caja(0.34, H0 - 0.3, 0.34, M.madera, px + s * dx, yS + (H0 - 0.3) / 2, pz + dz));
    G.add(caja(pw, 0.3, 0.24, M.madera, px, yS + H0 - 0.15, W / 2)); G.add(caja(0.24, 0.3, pd, M.madera, s * Lx / 2, yS + H0 - 0.15, pz));
    const e0 = s * (Lx / 2 - pw + 0.5), e1 = s * (Lx / 2 - pw + 1.7);
    barandaNegra(G, e1, W / 2 + 0.05, s * Lx / 2, W / 2 + 0.05, yS); barandaNegra(G, s * (Lx / 2 + 0.05), W / 2, s * (Lx / 2 + 0.05), W / 2 - pd + 0.3, yS);
    for (let k = 0; k < 3; k++) G.add(caja(1.2, yS - k * 0.2, 0.32, M.piedraClara, (e0 + e1) / 2, (yS - k * 0.2) / 2, W / 2 + 0.16 + k * 0.32));
    // postes de madera en las esquinas de piedra y tejado con tablas de alero
    for (const [x, z] of [[-s * Lx / 2, -W / 2], [s * Lx / 2, -W / 2], [-s * Lx / 2, W / 2]]) G.add(caja(0.34, H0, 0.34, M.madera, x, yS + H0 / 2, z));
    const hR = W / 2 * 0.3, tj = U.tejado({ w: Lx, d: W, h: hR, forma: 'dos', vuelo: 0.8, tipo: p.teja, semilla: p.seed, muro: piedra }); tj.position.y = yS + H0; G.add(tj);
    for (const z of [W / 2 + 0.8, -W / 2 - 0.8]) G.add(caja(Lx + 1.6, 0.28, 0.08, M.madera, 0, yS + H0 - 0.2, z));
    if (p.chimenea) { const ch = U.chimenea(-s * Lx * 0.25, -W * 0.15, hR + 1.0, piedra, M.canto); ch.position.y = yS + H0; G.add(ch); }
    for (const [x, z, rr] of [[s * (Lx / 2 - pw - 1.2), W / 2 + 0.9, 0.8], [s * (Lx / 2 - pw - 4), W / 2 + 0.8, 0.6]]) G.add(caja(rr * 2, rr * 1.5, rr * 1.4, M.seto, x, rr * 0.75, z));
    return G; }

  function casaGenerica(p, r) {   // serrano, moderno, mediterráneo
    const G = new THREE.Group(), q = { fachada: p.fachada, conBajo: true, bajo: 'casa', hBajo: 3.0, hp: 2.9, ventana: p.estilo === 'moderno' ? 'grande' : elige(r, ['cuadrada', 'vertical']), modulo: p.estilo === 'moderno' ? 4.2 : 3.2,
      carpinteria: p.estilo === 'moderno' ? 0x3d3f42 : elige(r, [0xf2f2ee, 0x6b4a2e]), persiana: elige(r, [0xe8e4d8, 0x8a6a48, 0x6b4a2e]), contra: p.estilo === 'serrano' && r() < 0.6, recercado: p.estilo === 'serrano' && U.FACHADAS[p.fachada].tipo !== 'piedra' ? 0xb9b3a6 : null,
      zocalo: p.estilo === 'serrano' ? 'granito' : 'ninguno', desgaste: 'limpia', balcon: p.plantas > 1 && r() < 0.5 ? 'sueltos' : 'ninguno', barandilla: p.estilo === 'moderno' ? 'cristal' : 'forja', reja: p.estilo !== 'moderno', puertaCol: elige(r, [0x5b3a22, 0x3d3f42, 0x7a2f2a]), azotea: 'antepecho', cornisa: false };
    const mats = U.materiales(q), alto = 3.0 + 2.9 * (p.plantas - 1);
    G.add(U.cuerpo(q, p.largo, p.fondo, alto, p.seed, mats, r, p.estilo === 'moderno'));
    if (p.estilo === 'moderno') { const v = caja(p.largo * 0.45, 3.0, p.fondo * 0.6, mats.muro, p.largo * 0.32, 1.5, p.fondo * 0.35); G.add(v); G.add(caja(p.largo * 0.45 + 0.6, 0.25, p.fondo * 0.6 + 1.6, L(0xe9e6df), p.largo * 0.32, 3.1, p.fondo * 0.35 + 0.5)); }
    else { const h = (p.estilo === 'mediterraneo' ? 0.28 : 0.42) * p.fondo / 2, tj = U.tejado({ w: p.largo, d: p.fondo, h, forma: p.cuatro ? 'cuatro' : 'dos', vuelo: 0.5, tipo: p.teja, semilla: p.seed, muro: mats.muro }); tj.position.y = alto; G.add(tj);
      const ch = U.chimenea(entre(r, -p.largo / 3, p.largo / 3), 0, h * 0.6 + 1, mats.muro, M.canto); ch.position.y = alto + h * 0.3; G.add(ch);
      // porche delantero con postes y tejadillo
      const pw = Math.min(p.largo * 0.5, 6), px = (r() - 0.5) * (p.largo - pw), pf = 2.4; G.add(caja(pw, 0.2, pf, M.piedraClara, px, 0.1, p.fondo / 2 + pf / 2));
      for (const dx of [-pw / 2 + 0.15, pw / 2 - 0.15]) G.add(caja(p.estilo === 'mediterraneo' ? 0.35 : 0.2, 2.5, p.estilo === 'mediterraneo' ? 0.35 : 0.2, p.estilo === 'mediterraneo' ? mats.muro : M.madera, px + dx, 1.35, p.fondo / 2 + pf - 0.15));
      const tp = U.tejado({ w: pw, d: pf, h: 0.5, forma: 'una', vuelo: 0.25, tipo: p.teja, semilla: p.seed + 1 }); tp.rotation.y = Math.PI; tp.position.set(px, 2.6, p.fondo / 2 + pf / 2); G.add(tp); }
    return G; }

  function params(seed, zona) { const r = rng(seed * 6007 + 11);
    const lujo = zona === 'lujo', estilo = zona === 'ventosilla' ? 'ventosilla' : zona === 'adosados' ? 'adosados' : lujo ? elige(r, ['moderno', 'moderno', 'clasico']) : elige(r, ['serrano', 'serrano', 'moderno', 'mediterraneo']);
    return { seed, zona, estilo, lujo, largo: lujo ? Math.round(entre(r, 18, 28)) : estilo === 'ventosilla' ? Math.round(entre(r, 12, 15.5) * 2) / 2 : Math.round(entre(r, 9, 15)), fondo: lujo ? Math.round(entre(r, 11, 16)) : estilo === 'ventosilla' ? Math.round(entre(r, 8.5, 10.5) * 2) / 2 : Math.round(entre(r, 8, 11)),
      plantas: lujo ? 2 : estilo === 'ventosilla' ? 1 : estilo === 'moderno' ? elige(r, [1, 2, 2]) : elige(r, [1, 2]), espejo: r() < 0.5,
      piedra: elige(r, ['granito', 'granitoDorado', 'granito']), teja: estilo === 'ventosilla' ? elige(r, ['tejaClara', 'tejaClara', 'tejaVieja', 'teja']) : elige(r, ['teja', 'teja', 'tejaVieja', 'pizarra']),
      fachada: estilo === 'clasico' ? elige(r, ['revocoBlanco', 'revocoCrema', 'sillarCaliza']) : estilo === 'serrano' ? elige(r, ['granito', 'revocoBlanco', 'revocoCrema', 'granitoDorado']) : estilo === 'moderno' ? elige(r, ['revocoBlanco', 'revocoGris', 'aplacado', 'revocoBlanco']) : estilo === 'mediterraneo' ? elige(r, ['encalado', 'revocoCrema', 'revocoSalmon']) : elige(r, ['ladrilloVisto', 'ladrilloOcre', 'revocoCrema', 'ladrilloRojo']),
      cuatro: estilo === 'clasico' || r() < 0.35, chimenea: r() < 0.7, piscina: lujo ? r() < 0.9 : r() < 0.4, tenis: lujo && r() < 0.3, valla: lujo ? elige(r, ['verja', 'piedra', 'seto']) : estilo === 'ventosilla' ? 'piedra' : elige(r, ['verja', 'seto', 'piedra', 'verja']), garaje: r() < 0.75, arboles: 2 + Math.floor(r() * 4),
      viviendas: estilo === 'adosados' ? 3 + Math.floor(r() * 4) : 1, semillaFachada: Math.floor(r() * 1e9) }; }

  function cerca(G, p, x0, x1, z0, z1, puertaX, r) {   // valla de la parcela con su puerta en el frente (z1)
    const hM = p.valla === 'piedra' ? 1.3 : 0.6, mat = p.valla === 'piedra' ? muroTex('granito', 6, 1.3, p.seed + 9) : U.materiales({ fachada: 'revocoBlanco' }).muro, pg = 3.2;
    const tramo = (a, b, z, alongX) => { const Lg = Math.abs(b - a); if (Lg < 0.2) return; const m = caja(alongX ? Lg : 0.45, hM, alongX ? 0.45 : Lg, mat, alongX ? (a + b) / 2 : z, hM / 2, alongX ? z : (a + b) / 2); G.add(m);
      G.add(caja(alongX ? Lg : 0.55, 0.1, alongX ? 0.55 : Lg, M.canto, alongX ? (a + b) / 2 : z, hM + 0.05, alongX ? z : (a + b) / 2));
      if (p.valla === 'verja') { const n = Math.floor(Lg / 0.14); for (let i = 0; i < n; i++) { const t = a + (b - a) * (i + 0.5) / n; G.add(caja(0.025, 1.1, 0.025, M.verja, alongX ? t : z, hM + 0.55, alongX ? z : t)); } G.add(caja(alongX ? Lg : 0.04, 0.05, alongX ? 0.04 : Lg, M.verja, alongX ? (a + b) / 2 : z, hM + 1.1, alongX ? z : (a + b) / 2)); }
      if (p.valla === 'seto') G.add(caja(alongX ? Lg : 0.8, 1.2, alongX ? 0.8 : Lg, M.seto, alongX ? (a + b) / 2 : z - Math.sign(z) * 0.6, hM + 0.6, alongX ? z - Math.sign(z) * 0.6 : (a + b) / 2)); };
    tramo(x0, puertaX - pg / 2, z1, true); tramo(puertaX + pg / 2, x1, z1, true); tramo(x0, x1, z0, true); tramo(z0, z1, x0, false); tramo(z0, z1, x1, false);
    for (const x of [puertaX - pg / 2 - 0.35, puertaX + pg / 2 + 0.35]) G.add(caja(0.7, hM + 0.5, 0.7, mat, x, (hM + 0.5) / 2, z1));
    for (const s of [-1, 1]) G.add(caja(pg / 2 - 0.04, hM + 0.25, 0.06, M.negro, puertaX + s * pg / 4, (hM + 0.25) / 2 + 0.05, z1)); }

  function anexo(G, x, z, w, d, abierto, p) {   // garaje o leñera: paredes blancas, tejado a un agua hacia dentro
    const h = 2.6; if (!abierto) G.add(caja(w, h, d, M.blanco, x, h / 2, z)); else { G.add(caja(w, h, 0.2, M.blanco, x, h / 2, z - d / 2 + 0.1)); for (const dx of [-w / 2 + 0.15, w / 2 - 0.15]) G.add(caja(0.2, h, 0.2, M.madera, x + dx, h / 2, z + d / 2 - 0.1)); for (let k = 0; k < 6; k++) G.add(caja(w - 0.8, 0.2, 0.8, k % 2 ? L(0x8a6342) : L(0x7a5637), x, 0.1 + k * 0.22, z - d / 2 + 0.6)); }
    const t = U.tejado({ w, d, h: 0.6, forma: 'una', vuelo: 0.3, tipo: 'teja', semilla: p.seed + 4 }); t.position.set(x, h, z); t.rotation.y = Math.PI; G.add(t);
    if (!abierto) G.add(caja(w - 1.0, 2.2, 0.05, M.madera, x, 1.1, z + d / 2 + 0.03)); }

  function chalet(seed, zona) {
    const p = params(seed, zona || 'ventosilla'), r = rng(p.semillaFachada), G = new THREE.Group();
    if (p.estilo === 'adosados') {   // hilera de adosados con jardín delante
      const w = Math.round(entre(r, 6, 8)), n = p.viviendas, q = Object.assign({}, p, { estilo: 'serrano', largo: w, plantas: 2, cuatro: false });
      for (let i = 0; i < n; i++) { const c = casaGenerica(q, rng(p.semillaFachada + i * 3)), x = (i - (n - 1) / 2) * w; c.position.x = x; G.add(c);
        G.add(caja(w - 0.1, 0.04, 5, M.cesped, x, 0.02, p.fondo / 2 + 2.6)); G.add(caja(0.2, 1.0, 5, U.materiales({ fachada: p.fachada }).muro, x - w / 2, 0.5, p.fondo / 2 + 2.6)); if (r() < 0.5) arbol(G, x + 1.5, p.fondo / 2 + 3, 3.5, 1.0, i); }
      G.add(caja(n * w, 0.8, 0.3, U.materiales({ fachada: p.fachada }).muro, 0, 0.4, p.fondo / 2 + 5.1));
      G.userData = { params: p }; return G; }
    const casa = p.estilo === 'ventosilla' ? casaVentosilla(p, r) : casaGenerica(p, r);
    const k = p.lujo ? 1.8 : 1, mx = entre(r, 5, 9) * k, atras = entre(r, 8, 14) * k + (p.piscina ? 6 : 0) + (p.tenis ? 20 : 0), delante = entre(r, 6, 10) * k, x0 = -p.largo / 2 - mx, x1 = p.largo / 2 + mx + (p.garaje ? 6 : 0), z0 = -p.fondo / 2 - atras, z1 = p.fondo / 2 + delante + (p.estilo === 'ventosilla' ? 1.5 : 0);
    G.add(casa); G.add(caja(x1 - x0, 0.03, z1 - z0, p.estilo === 'ventosilla' || r() < 0.3 ? M.grava : M.cesped, (x0 + x1) / 2, 0.015, (z0 + z1) / 2));
    if (p.estilo !== 'ventosilla') G.add(caja(x1 - x0 - 1, 0.035, z1 - z0 - 1, M.cesped, (x0 + x1) / 2, 0.02, (z0 + z1) / 2));
    const puertaX = entre(r, -p.largo / 4, p.largo / 4); cerca(G, p, x0, x1, z0, z1, puertaX, r);
    G.add(caja(1.6, 0.045, z1 - p.fondo / 2, M.grava, puertaX, 0.03, (z1 + p.fondo / 2) / 2));
    if (p.garaje) { anexo(G, x1 - 3.2, z0 + 3.4, 5, 5.5, false, p); if (r() < 0.6) anexo(G, x1 - 7.8, z0 + 2.4, 4, 3.5, true, p); }
    if (p.tenis) { const tz = z0 + 11; G.add(caja(23.8, 0.04, 11, L(0x3f7a8a), (x0 + x1) / 2 - 4, 0.04, tz)); for (const [w, d, x, z] of [[23, 0.06, 0, -5], [23, 0.06, 0, 5], [0.06, 10, -11.5, 0], [0.06, 10, 11.5, 0], [0.06, 10, 0, 0]]) G.add(caja(w, 0.02, d, L(0xffffff), (x0 + x1) / 2 - 4 + x, 0.07, tz + z)); G.add(caja(0.05, 1, 11, L(0x222222), (x0 + x1) / 2 - 4, 0.5, tz)); }
    if (p.piscina) piscina(G, entre(r, -p.largo / 4, p.largo / 4) - (p.garaje ? 2 : 0), -p.fondo / 2 - 6, entre(r, 7, 10), entre(r, 3.5, 4.5));
    for (let k = 0; k < p.arboles; k++) { const ex = r() < 0.5 ? x0 + 2 + r() * (mx - 3) : x1 - 2 - r() * 3, ez = z0 + 2 + r() * (z1 - z0 - 4); if (Math.abs(ez) < p.fondo / 2 + 1 && Math.abs(ex) < p.largo / 2 + 1) continue; arbol(G, ex, ez, entre(r, 4, 7), entre(r, 1.2, 2), k); }
    if (p.espejo && p.estilo !== 'ventosilla') G.scale.x = -1;
    G.userData = { params: p, casa };   /* R21d: el simulador usa solo la casa (la planta de OSM es la casa, no la parcela) */ return G; }

  EG.CATEGORIAS.push({ id: 'chalets', nombre: 'Chalets con parcela', desc: 'Variaciones de la casa de Ventosilla, chalets de urbanización y adosados. Con muro o verja, garaje, leñera, árboles y a veces piscina.',
    zonas: [['ventosilla', 'Como la casa de Ventosilla'], ['urbanizacion', 'Urbanización (serrano, moderno, mediterráneo)'], ['adosados', 'Adosados'], ['lujo', 'Villas de lujo (La Moraleja, Somosaguas, El Viso…)']], separacion: 52, crear: chalet,
    etiquetas: { zona: null, estilo: 'Tipo', largo: 'Casa: largo (m)', fondo: 'Casa: fondo (m)', plantas: 'Plantas', espejo: 'En espejo', piedra: 'Piedra', teja: 'Cubierta', fachada: 'Fachada', cuatro: 'Cuatro aguas', chimenea: 'Chimenea', piscina: 'Piscina', tenis: 'Pista de tenis', lujo: null, valla: 'Cerca', garaje: 'Garaje', arboles: 'Árboles', viviendas: 'Viviendas' },
    textos: { espejo: { true: 'sí', false: 'no' }, cuatro: { true: 'sí', false: 'no' }, chimenea: { true: 'sí', false: 'no' }, piscina: { true: 'sí', false: 'no' }, garaje: { true: 'sí', false: 'no' }, teja: { teja: 'teja árabe', tejaVieja: 'teja vieja', tejaClara: 'teja clara', pizarra: 'pizarra' }, valla: { piedra: 'muro de piedra', verja: 'murete con verja', seto: 'murete con seto' } } });
})(window.EdificiosGen);
/* Naves: industriales (polígono), agrícolas (con silos, abiertas, tenadas), almacenes con oficina. Uso de Catastro: industrial, almacén, agrario. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, elige, entre, caja, hex } = U;
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  const CHAPA = { gris: 0x9aa1a6, blanca: 0xdfe2e2, verde: 0x5e7d62, azul: 0x3d6a9a, granate: 0x8a3a33, beige: 0xc9b99a, crema: 0xe2d6b8 };
  const EMPRESAS = ['TALLERES GARCÍA', 'LOGÍSTICA SIERRA', 'MADERAS DEL NORTE', 'HIERROS LOZOYA', 'COOPERATIVA', 'PIENSOS SAN ISIDRO', 'RECAMBIOS AUTO', 'CARPINTERÍA', 'ALMACÉN', 'TRANSPORTES', 'CERÁMICAS', 'MUEBLES', 'GRÚAS', 'NEUMÁTICOS', 'ALUMINIOS', 'FRIGORÍFICOS'];
  function chapaTex(col, w, h, seed, opc) {   // pared de chapa en vertical, con portones, ventanas en banda y rótulo
    const r = rng(seed), PX = 14, W = Math.min(2048, Math.round(w * PX)), H = Math.max(32, Math.round(h * PX)), sx = W / w, sy = H / h, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = hex(col); g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 0.25 * sx) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x, 0, Math.max(1, 0.06 * sx), H); }
    if (opc.bloque) { g.fillStyle = '#b8b2a6'; g.fillRect(0, H - opc.bloque * sy, W, opc.bloque * sy); g.strokeStyle = 'rgba(0,0,0,.15)'; for (let y = H - opc.bloque * sy; y < H; y += 0.2 * sy) for (let x = (Math.round(y / (0.2 * sy)) % 2) * 0.2 * sx; x < W; x += 0.4 * sx) g.strokeRect(x, y, 0.4 * sx, 0.2 * sy); }
    if (opc.banda) { g.fillStyle = '#5d7180'; g.fillRect(0.5 * sx, H - (h - 0.9) * sy, W - sx, 0.6 * sy); g.fillStyle = 'rgba(255,255,255,.3)'; for (let x = 0; x < W; x += 1.2 * sx) g.fillRect(x, H - (h - 0.9) * sy, 2, 0.6 * sy); }
    for (const pt of opc.portones || []) { const X = (pt.x - pt.w / 2) * sx, Y = H - pt.h * sy; g.fillStyle = pt.col; g.fillRect(X, Y, pt.w * sx, pt.h * sy); g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = Y; y < H; y += 0.5 * sy) g.fillRect(X, y, pt.w * sx, 2); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(X, Y, pt.w * sx, pt.h * sy); }
    if (opc.rotulo) { g.fillStyle = opc.rotulo[1]; const rw = Math.min(W * 0.6, opc.rotulo[0].length * 0.6 * sx + sx), X = (W - rw) / 2, Y = 0.5 * sy; g.fillRect(X, Y, rw, 1.1 * sy); g.fillStyle = opc.rotulo[2]; g.font = `bold ${Math.round(0.75 * sy)}px Arial`; g.textAlign = 'center'; g.fillText(opc.rotulo[0], W / 2, Y + 0.85 * sy, rw - 8); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t }); }
  function paredes(G, w, d, h, mf, ml, mt) { const pl = (W, H, m, x, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m); p.position.set(x, H / 2, z); p.rotation.y = ry; p.castShadow = p.receiveShadow = true; G.add(p); };
    G.add(caja(w - 0.04, h, d - 0.04, L(0x888888), 0, h / 2, 0)); pl(w, h, mf, 0, d / 2 + 0.01, 0); pl(w, h, mt || ml, 0, -d / 2 - 0.01, Math.PI); pl(d, h, ml, w / 2 + 0.01, 0, Math.PI / 2); pl(d, h, ml, -w / 2 - 0.01, 0, -Math.PI / 2); }
  function silo(G, x, z, h, rr, mat) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, h, 16), mat); c.position.set(x, h / 2 + 2.5, z); c.castShadow = true; G.add(c); const cono = new THREE.Mesh(new THREE.ConeGeometry(rr, rr * 0.7, 16), mat); cono.position.set(x, h + 2.5 + rr * 0.35, z); G.add(cono);
    const pie = new THREE.Mesh(new THREE.ConeGeometry(rr, 1.6, 16), mat); pie.rotation.x = Math.PI; pie.position.set(x, 1.7, z); G.add(pie); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) G.add(caja(0.12, 2.6, 0.12, L(0x777777), x + a * rr * 0.6, 1.3, z + b * rr * 0.6)); }

  function params(seed, zona) { const r = rng(seed * 4241 + 7), tipo = zona === 'agricola' ? elige(r, ['agricola', 'tenada', 'abierta', 'agricola']) : zona === 'almacen' ? 'almacen' : elige(r, ['industrial', 'industrial', 'almacen']);
    return { seed, zona, tipo, largo: Math.round(tipo === 'tenada' ? entre(r, 18, 35) : entre(r, 20, 55)), fondo: Math.round(tipo === 'tenada' ? entre(r, 8, 12) : entre(r, 14, 30)), alto: tipo === 'tenada' ? entre(r, 3, 4) : entre(r, 6, 10),
      cubierta: tipo === 'tenada' ? elige(r, ['teja', 'tejaVieja', 'fibrocemento']) : elige(r, ['chapa', 'chapaBlanca', 'chapaRoja', 'fibrocemento', 'chapaVerde']), forma: tipo === 'industrial' && r() < 0.3 ? 'curva' : 'dos', pendiente: entre(r, 0.12, 0.25),
      color: elige(r, Object.keys(CHAPA)), zocaloBloque: r() < 0.6 ? entre(r, 1, 3) : 0, portones: 1 + Math.floor(r() * 3), colorPorton: elige(r, ['#d6d6d2', '#c0392b', '#2c5f8a', '#7f8c8d', '#e3b53a', '#3c6e47']),
      rotulo: tipo !== 'agricola' && tipo !== 'tenada' && tipo !== 'abierta' && r() < 0.75, oficina: tipo === 'almacen' || (tipo === 'industrial' && r() < 0.45), silos: tipo === 'agricola' && r() < 0.7 ? 1 + Math.floor(r() * 3) : 0,
      patio: tipo === 'industrial' || tipo === 'almacen', muelles: tipo === 'almacen' ? 2 + Math.floor(r() * 4) : 0, lucernario: r() < 0.5, semillaFachada: Math.floor(r() * 1e9) }; }

  function nave(seed, zona) {
    const p = params(seed, zona || 'industrial'), r = rng(p.semillaFachada), G = new THREE.Group(), w = p.largo, d = p.fondo, h = p.alto;
    if (p.tipo === 'tenada') {   // tenada de piedra o bloque, baja y larga, con tejado de teja a un agua o dos
      const m = new THREE.MeshLambertMaterial({ map: U.texturaFachada({ fachada: elige(r, ['granito', 'pizarraMamp', 'adobe', 'calizaTosca']), sinHuecos: true, desgaste: 'manchas' }, w, h, false, p.seed, false).t });
      paredes(G, w, d, h, m, m); for (let x = -w / 2 + 3; x < w / 2 - 2; x += 5) G.add(caja(1.6, 1.8, 0.1, L(0x4a3426), x, 0.9, d / 2 + 0.06));
      const t = U.tejado({ w, d, h: 0.3 * d / 2, forma: 'dos', vuelo: 0.4, tipo: p.cubierta, semilla: p.seed, muro: m }); t.position.y = h; G.add(t); G.userData = { params: p }; return G; }
    if (p.tipo === 'abierta') {   // cobertizo abierto: pórticos metálicos, cubierta y balas de paja
      const mp = L(0x6e7377); for (let x = -w / 2; x <= w / 2 + 0.01; x += 6) for (const z of [-d / 2, d / 2]) G.add(caja(0.3, h, 0.3, mp, x, h / 2, z));
      G.add(caja(w, h, 0.1, chapaTex(CHAPA[p.color], w, h, p.seed, {}), 0, h / 2, -d / 2));
      const t = U.tejado({ w, d, h: p.pendiente * d / 2, forma: 'dos', vuelo: 0.3, tipo: p.cubierta, semilla: p.seed }); t.position.y = h; G.add(t);
      const bala = L(0xd9b85c); for (let i = 0; i < 6 + r() * 30; i++) G.add(caja(2.4, 1.2, 1.2, bala, -w / 2 + 2 + (i % 8) * 2.5, 0.6 + Math.floor(i / 16) * 1.2, -d / 2 + 1.5 + (Math.floor(i / 8) % 2) * 1.3));
      G.userData = { params: p }; return G; }
    const col = CHAPA[p.color], port = []; for (let i = 0; i < p.portones; i++) port.push({ x: (i + 1) * w / (p.portones + 1) - w / 2 + w / 2, w: entre(r, 4, 6), h: Math.min(h - 1, entre(r, 4, 5.5)), col: p.colorPorton });
    const rot = p.rotulo ? [elige(r, EMPRESAS), elige(r, ['#ffffff', '#1d3557', '#c0392b', '#f1c40f']), '#000'] : null; if (rot) rot[2] = rot[1] === '#ffffff' || rot[1] === '#f1c40f' ? '#1d1d1d' : '#ffffff';
    const mf = chapaTex(col, w, h, p.seed, { bloque: p.zocaloBloque, banda: r() < 0.5, portones: port, rotulo: rot }), ml = chapaTex(col, d, h, p.seed + 1, { bloque: p.zocaloBloque, banda: r() < 0.5, portones: r() < 0.4 ? [{ x: d / 2, w: 4.5, h: 4.5, col: p.colorPorton }] : [] }), mt = chapaTex(col, w, h, p.seed + 2, { bloque: p.zocaloBloque });
    paredes(G, w, d, h, mf, ml, mt);
    const muro = L(col), t = U.tejado({ w, d, h: p.forma === 'curva' ? 0.18 * d / 2 : p.pendiente * d / 2, forma: p.forma, vuelo: 0.3, tipo: p.cubierta, semilla: p.seed, muro }); t.position.y = h; G.add(t);
    if (p.lucernario) for (let x = -w / 2 + 3; x < w / 2 - 3; x += 6) { const lz = d / 4, lc = caja(2, 0.06, 1.4, new THREE.MeshLambertMaterial({ color: 0xdfeaf0, transparent: true, opacity: 0.85 }), x, h + p.pendiente * lz + 0.04, d / 4); lc.rotation.x = Math.atan(p.pendiente); if (p.forma !== 'curva') G.add(lc); }
    if (p.oficina) { const ow = Math.min(12, w * 0.4), oh = 7, ox = -w / 2 + ow / 2, q = { fachada: elige(r, ['revocoBlanco', 'aplacado', 'ladrilloVisto', 'revocoGris']), conBajo: true, bajo: 'portal', hBajo: 3.5, hp: 3.5, ventana: 'apaisada', modulo: 3, carpinteria: 0x3d3f42, persiana: 0x9aa0a4, zocalo: 'ninguno', desgaste: 'limpia', balcon: 'ninguno', azotea: 'antepecho', cornisa: false, reja: false };
      const o = U.cuerpo(q, ow, 7, oh, p.seed + 3, U.materiales(q), r, true); o.position.set(ox, 0, d / 2 + 3.5); G.add(o); }
    for (let i = 0; i < p.muelles; i++) { const x = -w / 2 + w * (i + 0.5) / p.muelles; G.add(caja(3.2, 1.2, 1.5, L(0x7f8c8d), x, 0.6, -d / 2 - 0.75)); G.add(caja(3.4, 3.4, 0.4, L(0x222222), x, 2.9, -d / 2 - 0.2)); }
    for (let i = 0; i < p.silos; i++) silo(G, w / 2 + 3 + i * 3.6, -d / 4, entre(r, 6, 9), 1.5, L(0xc9ccce));
    if (p.patio) { G.add(caja(w + 10, 0.03, d + 16, L(0x8f8b84), 0, 0.015, 2)); const vm = L(0x4a6e3a); for (const [ww, x, z] of [[w + 10, 0, d / 2 + 10], [w + 10, 0, -d / 2 - 6]]) { G.add(caja(ww, 2, 0.05, new THREE.MeshLambertMaterial({ color: 0x5c6b5e, transparent: true, opacity: 0.3 }), x, 1, z)); } for (const x of [-w / 2 - 5, w / 2 + 5]) G.add(caja(0.05, 2, d + 16, new THREE.MeshLambertMaterial({ color: 0x5c6b5e, transparent: true, opacity: 0.3 }), x, 1, 2)); }
    G.userData = { params: p }; return G; }

  EG.CATEGORIAS.push({ id: 'naves', nombre: 'Naves', desc: 'Naves de polígono con rótulo, oficinas y muelles; almacenes; naves agrícolas con silos, cobertizos con paja y tenadas de piedra.',
    zonas: [['industrial', 'Polígono industrial'], ['almacen', 'Almacenes y logística'], ['agricola', 'Agrícolas y ganaderas']], separacion: 85, columnas: 5, crear: nave,
    etiquetas: { zona: null, tipo: 'Tipo', largo: 'Largo (m)', fondo: 'Fondo (m)', alto: 'Alto (m)', cubierta: 'Cubierta', forma: 'Forma', pendiente: null, color: 'Color', zocaloBloque: 'Zócalo de bloque (m)', portones: 'Portones', colorPorton: null, rotulo: 'Rótulo', oficina: 'Oficinas', silos: 'Silos', patio: 'Patio vallado', muelles: 'Muelles de carga', lucernario: 'Lucernarios' },
    textos: { forma: { dos: 'a dos aguas', curva: 'curva' }, rotulo: { true: 'sí', false: 'no' }, oficina: { true: 'sí', false: 'no' }, patio: { true: 'sí', false: 'no' }, lucernario: { true: 'sí', false: 'no' }, tipo: { industrial: 'industrial', almacen: 'almacén', agricola: 'agrícola', tenada: 'tenada', abierta: 'cobertizo abierto' } } });
})(window.EdificiosGen);
/* Monumentos hechos a mano, al nivel de la catedral de Sigüenza (2-dic). Cada uno con su planta de OSM (medidas y giro) para encajarlo en su sitio.
   Piezas comunes: textura de sillería en coordenadas del mundo, bolas y almenas instanciadas (miles de piezas sin coste), arquerías, torres con matacanes. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, caja } = U, V = window.V399;
  const L = c => new THREE.MeshLambertMaterial({ color: c });

  /* sillería: una textura de 4 × 4 m que se repite; las caras se texturizan por su posición, así no se estira en piezas grandes */
  const texS = {};
  function matPiedra(fach, tinte) { const k = fach + (tinte || ''); if (texS[k]) return texS[k];
    const t = U.texturaFachada({ fachada: fach, sinHuecos: true, desgaste: 'limpia' }, 4, 4, false, 7, false).t; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return texS[k] = new THREE.MeshLambertMaterial({ map: t, color: tinte || 0xffffff }); }
  function uvMundo(geo, esc) {   // proyección por la cara dominante de cada vértice (vale para cajas, cilindros y prismas)
    const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2), s = 1 / (esc || 4);
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ay >= ax && ay >= az) { uv[2 * i] = x * s; uv[2 * i + 1] = z * s; } else if (ax >= az) { uv[2 * i] = z * s; uv[2 * i + 1] = y * s; } else { uv[2 * i] = x * s; uv[2 * i + 1] = y * s; } }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; }
  function pieza(G, geo, mat, x, y, z, ry) { geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.updateMatrixWorld();
    // las UV se calculan ya colocadas, para que las hiladas casen entre piezas
    const g2 = geo.clone().applyMatrix4(m.matrixWorld); uvMundo(g2); geo.setAttribute('uv', g2.attributes.uv); m.castShadow = m.receiveShadow = true; G.add(m); return m; }
  const bloque = (G, mat, w, h, d, x, y, z, ry) => pieza(G, new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry);
  const cilindro = (G, mat, r1, r2, h, x, y, z, seg) => pieza(G, new THREE.CylinderGeometry(r1, r2, h, seg || 24), mat, x, y + h / 2, z);

  /* instancias: bolas, almenas y canecillos en un solo objeto cada uno */
  function instancias(G, geo, mat, lista) { if (!lista.length) return; const im = new THREE.InstancedMesh(geo, mat, lista.length), o = new THREE.Object3D();
    lista.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[3] || 0, 0); o.scale.set(q[4] || 1, q[5] || 1, q[6] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; im.receiveShadow = true; G.add(im); }
  /* recorre el borde de un rectángulo o un círculo y devuelve puntos con su rumbo */
  function bordeRect(cx, cz, w, d, paso, ry) { const P = [], c = Math.cos(ry || 0), s = Math.sin(ry || 0), rot = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
    for (const [x0, z0, x1, z1] of [[-w / 2, d / 2, w / 2, d / 2], [w / 2, d / 2, w / 2, -d / 2], [w / 2, -d / 2, -w / 2, -d / 2], [-w / 2, -d / 2, -w / 2, d / 2]]) { const Lg = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(Lg / paso)), a = Math.atan2(-(z1 - z0), x1 - x0) + (ry || 0);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [X, Z] = rot(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); P.push([X, Z, a]); } } return P; }
  function bordeCirc(cx, cz, r, paso) { const n = Math.max(6, Math.round(2 * Math.PI * r / paso)), P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, -a + Math.PI / 2]); } return P; }
  const BOLA = new THREE.SphereGeometry(0.2, 8, 6), MERLON = new THREE.BoxGeometry(0.9, 1.0, 0.55), CANEC = new THREE.BoxGeometry(0.35, 0.7, 0.6);
  function almenado(G, mat, borde, y, conBolas, matBola) { instancias(G, MERLON, mat, borde.filter((_, i) => i % 2 === 0).map(p => [p[0], y + 0.5, p[1], p[2]]));
    if (conBolas) instancias(G, BOLA, matBola || mat, borde.filter((_, i) => i % 2 === 0).map(p => [p[0], y + 1.2, p[1]])); }
  function matacan(G, mat, borde, y) { instancias(G, CANEC, mat, borde.map(p => [p[0], y + 0.35, p[1], p[2]])); }

  /* arquería: n arcos de medio punto o carpanel sobre columnas en un plano de ancho w; devuelve un grupo para colocar */
  function arqueria(mat, w, h, n, grosor, tipo) { const G = new THREE.Group(), paso = w / n, col = Math.min(0.5, paso * 0.18), r = (paso - col) / 2, hc = h - r * (tipo === 'carpanel' ? 0.6 : 1);
    for (let i = 0; i <= n; i++) bloque(G, mat, col, hc, grosor, -w / 2 + i * paso, 0, 0);
    for (let i = 0; i < n; i++) { const cx = -w / 2 + (i + 0.5) * paso, sh = new THREE.Shape(); sh.moveTo(-paso / 2, 0); sh.lineTo(-paso / 2, h - hc + 0.4); sh.lineTo(paso / 2, h - hc + 0.4); sh.lineTo(paso / 2, 0); sh.lineTo(r, 0);
      sh.absellipse(0, 0, r, tipo === 'carpanel' ? r * 0.6 : r, 0, Math.PI, false); sh.lineTo(-paso / 2, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: grosor, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -grosor / 2); pieza(G, g, mat, cx, hc, 0); }
    return G; }

  /* ================= CASTILLO DE MANZANARES EL REAL (castillo nuevo de los Mendoza) =================
     Planta de OSM: 1.229 m², núcleo de ~33 × 29 m entre centros de torre. Torres cilíndricas en tres esquinas, la del homenaje al SE (poligonal),
     galería gótica de Juan Guas en la fachada que mira al embalse, bolas en torres y cornisa, barbacana con cruces en las saeteras. */
  function manzanares() {
    const G = new THREE.Group(), gr = matPiedra('sillarCaliza', 0xf3e2c4), grB = matPiedra('sillarCaliza', 0xfff4e0), bola = L(0xe8dcc4), oscuro = L(0x2a241e);
    const W = 30, D = 26, H = 15;   // núcleo (x hacia el SE-S, z hacia el embalse)
    // crujías alrededor del patio
    for (const [w, d, x, z] of [[W, 7, 0, D / 2 - 3.5], [W, 7, 0, -D / 2 + 3.5], [7, D - 14, W / 2 - 3.5, 0], [7, D - 14, -W / 2 + 3.5, 0]]) bloque(G, gr, w, H, d, x, 0, z);
    // patio porticado de dos pisos
    for (const [w, x, z, ry] of [[W - 14, 0, D / 2 - 7.3, 0], [W - 14, 0, -D / 2 + 7.3, Math.PI], [D - 14, W / 2 - 7.3, 0, Math.PI / 2], [D - 14, -W / 2 + 7.3, 0, -Math.PI / 2]]) for (const y of [0, 4.6]) { const a = arqueria(grB, w, 4.2, Math.round(w / 2.4), 0.5, 'carpanel'); a.position.set(x, y, z); a.rotation.y = ry; G.add(a); }
    bloque(G, L(0x9b917f), W - 14, 0.1, D - 14, 0, 0, 0);
    // galería de Juan Guas: logia en lo alto de la fachada del embalse (z+), con antepecho de tracería
    const gal = arqueria(grB, W - 8, 4.0, 9, 0.6, 'medio'); gal.position.set(0, H - 1.0, D / 2 + 0.2); G.add(gal); bloque(G, oscuro, W - 8.4, 3.6, 0.2, 0, H - 1.0, D / 2 - 1.2); bloque(G, grB, W - 8, 0.4, 2.2, 0, H - 1.4, D / 2 - 0.6);
    const traceria = []; for (let x = -(W - 8) / 2 + 0.3; x < (W - 8) / 2; x += 0.45) traceria.push([x, H - 0.6, D / 2 + 0.55]); instancias(G, new THREE.TorusGeometry(0.18, 0.05, 4, 10), grB, traceria);
    bloque(G, gr, W, 0.6, 1.0, 0, H + 3.0, D / 2 + 0.1);
    // cornisa con bolas y almenas del núcleo
    matacan(G, gr, bordeRect(0, 0, W + 0.8, D + 0.8, 0.9), H - 1.2); bloque(G, gr, W + 1.2, 0.5, 1.0, 0, H, D / 2 + 0.1); bloque(G, gr, W + 1.2, 0.5, 1.0, 0, H, -D / 2 - 0.1); bloque(G, gr, 1.0, 0.5, D + 1.2, W / 2 + 0.1, H, 0); bloque(G, gr, 1.0, 0.5, D + 1.2, -W / 2 - 0.1, H, 0);
    almenado(G, gr, bordeRect(0, 0, W + 0.6, D + 0.6, 1.0).filter(p => !(p[1] > D / 2 && Math.abs(p[0]) < (W - 8) / 2)), H + 0.5, true, bola);
    // torres cilíndricas de esquina (NO, SO, NE) con su torrecilla encima, matacanes y bolas
    const esquinas = [[-W / 2, D / 2], [-W / 2, -D / 2], [W / 2, -D / 2]];
    for (const [x, z] of esquinas) { const r = 4.0, ht = H + 4; cilindro(G, gr, r, r + 0.3, ht, x, 0, z, 28); matacan(G, gr, bordeCirc(x, z, r + 0.35, 0.8), ht - 1.0); cilindro(G, gr, r + 0.7, r + 0.7, 0.5, x, ht, z, 28); almenado(G, gr, bordeCirc(x, z, r + 0.4, 0.9), ht + 0.5, true, bola);
      cilindro(G, gr, 1.8, 1.9, 4.2, x, ht + 0.5, z, 20); cilindro(G, gr, 2.2, 2.2, 0.35, x, ht + 4.7, z, 20); instancias(G, BOLA, bola, bordeCirc(x, z, 2.0, 0.6).map(p => [p[0], ht + 5.25, p[1]]));
      instancias(G, BOLA, bola, bordeCirc(x, z, r + 0.32, 0.7).map(p => [p[0], ht - 3.5, p[1], 0, 1.2, 1.2, 1.2])); }   // faja de bolas a media altura
    // torre del homenaje al SE (poligonal: prisma de 8 lados ensanchado), más alta, con garitas en las esquinas
    const hx = W / 2 + 1.5, hz = D / 2 + 1.0, hh = H + 9; pieza(G, new THREE.CylinderGeometry(6.2, 6.6, hh, 8), gr, hx, hh / 2, hz); G.children[G.children.length - 1].rotation.y = Math.PI / 8;
    matacan(G, gr, bordeCirc(hx, hz, 6.7, 0.8), hh - 1.0); cilindro(G, gr, 7.3, 7.3, 0.5, hx, hh, hz, 8); almenado(G, gr, bordeCirc(hx, hz, 7.0, 0.9), hh + 0.5, true, bola);
    for (let k = 0; k < 8; k += 2) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, gx = hx + Math.cos(a) * 6.9, gz = hz + Math.sin(a) * 6.9; cilindro(G, gr, 0.9, 0.6, 3.0, gx, hh - 2.0, gz, 12); cilindro(G, gr, 1.0, 1.0, 0.3, gx, hh + 1.0, gz, 12); instancias(G, BOLA, bola, bordeCirc(gx, gz, 0.9, 0.45).map(p => [p[0], hh + 1.5, p[1]])); }
    for (const y of [5, 10, 15]) bloque(G, oscuro, 0.6, 1.2, 0.2, hx + 6.3, y, hz);   // ventanucos
    // ventanas del núcleo (pocas y altas, de palacio)
    for (let i = -2; i <= 2; i++) { bloque(G, oscuro, 0.9, 1.8, 0.1, i * 5, 8, -D / 2 - 0.06); bloque(G, oscuro, 0.9, 1.8, 0.1, -W / 2 - 0.06, 8, i * 4, Math.PI / 2); }
    // barbacana: muro bajo alrededor, con cubos en las esquinas, almenas y cruces del Santo Sepulcro en las saeteras
    const BW = W + 16, BD = D + 14, bh = 5.5, bx = 1.0, bz = 0.5;
    for (const [w, d, x, z] of [[BW, 1.2, bx, bz + BD / 2], [BW, 1.2, bx, bz - BD / 2], [1.2, BD, bx + BW / 2, bz], [1.2, BD, bx - BW / 2, bz]]) { if (x < bx - 1) { bloque(G, gr, w, bh, (BD - 6) / 2, x, 0, bz + BD / 4 + 1.5); bloque(G, gr, w, bh, (BD - 6) / 2, x, 0, bz - BD / 4 - 1.5); continue; } bloque(G, gr, w, bh, d, x, 0, z); }
    almenado(G, gr, bordeRect(bx, bz, BW, BD, 1.0).filter(p => !(p[0] < bx - BW / 2 + 1 && Math.abs(p[1] - bz) < 3)), bh, false);
    for (const [x, z] of [[bx - BW / 2, bz - BD / 2], [bx - BW / 2, bz + BD / 2], [bx + BW / 2, bz - BD / 2], [bx + BW / 2, bz + BD / 2]]) { cilindro(G, gr, 2.4, 2.6, bh + 1.5, x, 0, z, 20); almenado(G, gr, bordeCirc(x, z, 2.5, 0.9), bh + 1.5, true, bola); }
    const cruces = []; for (const p of bordeRect(bx, bz, BW + 0.65, BD + 0.65, 3.5)) cruces.push([p[0], 2.6, p[1], p[2]]); instancias(G, new THREE.BoxGeometry(0.12, 0.9, 0.06), oscuro, cruces); instancias(G, new THREE.BoxGeometry(0.5, 0.12, 0.06), oscuro, cruces.map(c => [c[0], 2.85, c[2], c[3]]));
    // puerta de la barbacana (al oeste) con arco y escudo
    bloque(G, gr, 1.6, bh + 2, 1.6, bx - BW / 2, 0, bz + 3.2); bloque(G, gr, 1.6, bh + 2, 1.6, bx - BW / 2, 0, bz - 3.2); bloque(G, gr, 1.6, 1.4, 8.0, bx - BW / 2, bh + 0.6, bz); bloque(G, L(0x3a2a1c), 0.2, 3.6, 4.4, bx - BW / 2 + 0.2, 0, bz);
    bloque(G, L(0xd6c6a0), 0.2, 1.4, 1.1, bx - BW / 2 - 0.8, bh - 0.6, bz);
    // explanada de granito y hierba
    bloque(G, L(0x9a917e), BW + 24, 0.06, BD + 24, bx, -0.06, bz);
    G.userData = { params: { tipo: 'Castillo de Manzanares el Real (de los Mendoza)', lugar: '40,7272 · −3,8621 (planta de OSM, 1.229 m²)', torres: '3 cilíndricas con torrecilla y la del homenaje poligonal al SE',
      galería: 'gótica de Juan Guas, mirando al embalse', decoración: 'bolas en torres, garitas y cornisa', barbacana: 'con cubos, almenas y cruces en las saeteras' } };
    return G; }


  /* ================= MONASTERIO DE SANTA MARÍA DE EL PAULAR (Rascafría) =================
     Planta de OSM: 12.961 m² de edificio en un recinto de unos 160 × 170 m. Cartuja: gran claustro rodeado de celdas con su huerto,
     iglesia gótica de una nave con atrio y portada flamígera, Sagrario barroco tras el ábside (cúpula con linterna), palacio y claustrillo. */
  function paular() {
    const G = new THREE.Group(), gr = matPiedra('granito', 0xf2ece0), sil = matPiedra('sillarGranito', 0xfff6e8), cal = L(0xefe8da), oscuro = L(0x2a241e), r = rng(77);
    const teja = (w, d, h, x, y, z, ry, forma) => { const t = U.tejado({ w, d, h, forma: forma || 'dos', vuelo: 0.6, tipo: 'tejaVieja', semilla: 7, muro: cal }); t.position.set(x, y, z); t.rotation.y = ry || 0; G.add(t); };
    // claustro grande: cuatro pandas con arquería hacia el jardín y tejado a un agua
    const C = 64, pw = 4.5, ch = 5.2;
    for (const [w, x, z, ry] of [[C, 0, C / 2, 0], [C, 0, -C / 2, Math.PI], [C, C / 2, 0, Math.PI / 2], [C, -C / 2, 0, -Math.PI / 2]]) {
      const g = new THREE.Group(); bloque(g, gr, w + pw, ch, 0.8, 0, 0, pw / 2); const a = arqueria(sil, w - pw, ch - 0.6, Math.round((w - pw) / 3.2), 0.7, 'medio'); a.position.set(0, 0, -pw / 2); g.add(a);
      const t = U.tejado({ w: w + pw, d: pw + 1, h: 1.4, forma: 'una', vuelo: 0.4, tipo: 'tejaVieja', semilla: 3 }); t.position.set(0, ch, 0); t.rotation.y = Math.PI; g.add(t);
      for (let i = -3; i <= 3; i++) bloque(g, sil, 0.8, ch + 0.6, 0.6, i * w / 7, 0, -pw / 2 - 0.4);   // contrafuertes
      g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); }
    bloque(G, L(0x6f8a4a), C - 2 * pw, 0.08, C - 2 * pw, 0, 0, 0);
    // templete en el centro del claustro y cipreses
    pieza(G, new THREE.CylinderGeometry(3.2, 3.2, 4.5, 8), sil, 0, 2.25, 0); pieza(G, new THREE.ConeGeometry(4.0, 2.6, 8), L(0x9a6a4a), 0, 5.8, 0); pieza(G, new THREE.SphereGeometry(0.4, 10, 8), sil, 0, 7.3, 0);
    const cip = []; for (const [x, z] of [[-18, -18], [18, -18], [-18, 18], [18, 18], [-9, 0], [9, 0], [0, -9], [0, 9]]) cip.push([x, 4.5, z]); instancias(G, new THREE.ConeGeometry(1.1, 9, 8), L(0x2f4a28), cip);
    // celdas de los monjes: casitas con su huerto tapiado, por fuera del claustro en tres lados
    const celdas = [];
    for (const [lado, n] of [['s', 6], ['e', 6], ['o', 5]]) for (let i = 0; i < n; i++) { const t = -C / 2 + 6 + i * (C - 12) / (n - 1), off = C / 2 + 9;
      const [x, z, ry] = lado === 's' ? [t, off, 0] : lado === 'e' ? [off, t, Math.PI / 2] : [-off, t, -Math.PI / 2]; celdas.push([x, z, ry]); }
    for (const [x, z, ry] of celdas) { const g = new THREE.Group(); bloque(g, cal, 7, 4.6, 7, 0, 0, -1); const t = U.tejado({ w: 7, d: 7, h: 1.6, forma: 'cuatro', vuelo: 0.4, tipo: 'tejaVieja', semilla: 5 }); t.position.set(0, 4.6, -1); g.add(t);
      bloque(g, gr, 10, 2.4, 0.5, 0, 0, 7.6); bloque(g, gr, 0.5, 2.4, 9, -5, 0, 3.4); bloque(g, gr, 0.5, 2.4, 9, 5, 0, 3.4); bloque(g, L(0x5f7a3e), 9.4, 0.06, 7.6, 0, 0, 4.1);
      bloque(g, oscuro, 0.9, 1.1, 0.1, 0, 2.2, 2.55); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); }
    // iglesia al norte: una nave con contrafuertes y ventanales, ábside poligonal al este
    const iz = -C / 2 - 12, iw = 62, id = 13, ih = 15;
    bloque(G, gr, iw, ih, id, 0, 0, iz); teja(iw, id, 4.2, 0, ih, iz);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) bloque(G, sil, 1.4, ih - 1, 1.6, -iw / 2 + 3 + i * (iw - 6) / 8, 0, iz + s * (id / 2 + 0.8));
    for (let i = 0; i < 8; i++) { const x = -iw / 2 + 3 + (i + 0.5) * (iw - 6) / 8; bloque(G, oscuro, 1.6, 4.5, 0.1, x, 8.5, iz - id / 2 - 0.06); }
    pieza(G, new THREE.CylinderGeometry(id / 2, id / 2, ih, 8, 1, false, 0, Math.PI), gr, iw / 2, ih / 2, iz); G.children[G.children.length - 1].rotation.y = -Math.PI / 2;
    pieza(G, new THREE.ConeGeometry(id / 2 + 0.5, 4.2, 8, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ map: U.texCubierta('tejaVieja', 7) }), iw / 2, ih + 2.1, iz); G.children[G.children.length - 1].rotation.y = -Math.PI / 2;
    // Sagrario barroco detrás del ábside: cuerpo octogonal con cúpula de pizarra y linterna
    const sx = iw / 2 + 12; pieza(G, new THREE.CylinderGeometry(6.5, 6.5, 13, 8), cal, sx, 6.5, iz); bloque(G, cal, 6, 10, 8, iw / 2 + 5, 0, iz);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(6.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ map: U.texCubierta('pizarra', 3) })); cup.position.set(sx, 13, iz); cup.scale.y = 0.85; cup.castShadow = true; G.add(cup);
    cilindro(G, cal, 1.5, 1.5, 3.2, sx, 18.4, iz, 8); pieza(G, new THREE.ConeGeometry(1.9, 3.0, 8), new THREE.MeshLambertMaterial({ map: U.texCubierta('pizarra', 3) }), sx, 23.1, iz); pieza(G, new THREE.SphereGeometry(0.35, 8, 6), L(0xc9a43c), sx, 24.9, iz);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; bloque(G, oscuro, 1.0, 2.2, 0.1, sx + Math.cos(a) * 6.55, 8, iz + Math.sin(a) * 6.55, -a + Math.PI / 2); }
    // atrio y portada flamígera a los pies (oeste): arco apuntado, arquivoltas y pináculos
    const ax = -iw / 2 - 5; bloque(G, gr, 10, 9, id + 4, ax, 0, iz); teja(10, id + 4, 2.4, ax, 9, iz, Math.PI / 2);
    const port = new THREE.Group(); bloque(port, sil, 5.4, 7.6, 1.2, 0, 0, 0); bloque(port, oscuro, 2.4, 4.4, 0.2, 0, 0, 0.55);
    for (let k = 0; k < 3; k++) { const ar = new THREE.Mesh(new THREE.TorusGeometry(1.4 + k * 0.4, 0.12, 6, 16, Math.PI), sil); ar.position.set(0, 4.4, 0.6 + k * 0.05); ar.scale.y = 1.3; port.add(ar); }
    for (const s of [-1, 1]) { bloque(port, sil, 0.5, 8.6, 0.5, s * 2.9, 0, 0.6); pieza(port, new THREE.ConeGeometry(0.35, 1.6, 4), sil, s * 2.9, 9.4, 0.6); }
    bloque(port, L(0xd8c9a2), 1.6, 1.4, 0.15, 0, 5.9, 0.62); port.position.set(ax - 5.0, 0, iz); port.rotation.y = -Math.PI / 2; G.add(port);
    // palacio (hospedería) al oeste del claustro: tres plantas con ventanas
    const q = { fachada: 'granito', conBajo: true, bajo: 'casa', hBajo: 3.6, hp: 3.4, ventana: 'vertical', modulo: 3.4, carpinteria: 0x6b4a2e, persiana: 0x6b4a2e, contra: true, recercado: 0xd8d0c0, zocalo: 'ninguno', desgaste: 'manchas', balcon: 'ninguno', reja: true, sinPuerta: false };
    const pal = U.cuerpo(q, 58, 14, 10.4, 11, U.materiales(q), r, false); pal.position.set(-C / 2 - 30, 0, -10); pal.rotation.y = Math.PI / 2; G.add(pal); teja(58, 14, 3.6, -C / 2 - 30, 10.4, -10, Math.PI / 2);
    // claustrillo, sala capitular y refectorio entre la iglesia y el palacio
    bloque(G, cal, 24, 8, 20, -C / 2 - 10, 0, iz + 6); teja(24, 20, 3.0, -C / 2 - 10, 8, iz + 6, 0, 'cuatro');
    // tapia del recinto
    const tapia = (x0, z0, x1, z1) => { const Lg = Math.hypot(x1 - x0, z1 - z0); bloque(G, gr, Lg, 3.2, 0.7, (x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0)); };
    tapia(-80, -62, 76, -62); tapia(76, -62, 76, 66); tapia(76, 66, -80, 66); tapia(-80, 66, -80, 14); tapia(-80, -6, -80, -62);
    bloque(G, L(0x8f8a78), 162, 0.06, 132, -2, -0.06, 2);
    G.userData = { params: { tipo: 'Monasterio de Santa María de El Paular (Rascafría)', lugar: '40,8886 · −3,8878 (planta de OSM, 12.961 m²)', partes: 'claustro grande con templete y 17 celdas con huerto, iglesia gótica con atrio y portada, Sagrario barroco con cúpula, palacio, claustrillo y tapia' } };
    return G; }


  /* utilidades de cubiertas */
  const matTex = (tipo, s) => new THREE.MeshLambertMaterial({ map: U.texCubierta(tipo, s || 3) });
  function chapitel(G, x, y, z, r, h, tipo) { pieza(G, new THREE.ConeGeometry(r, h, 20), matTex(tipo || 'pizarra'), x, y + h / 2, z); pieza(G, new THREE.SphereGeometry(r * 0.12, 8, 6), L(0xc9a43c), x, y + h + r * 0.1, z); }
  function tejadoPiz(G, w, d, h, x, y, z, ry, forma, tipo) { const t = U.tejado({ w, d, h, forma: forma || 'cuatro', vuelo: 0.3, tipo: tipo || 'pizarra', semilla: 3 }); t.position.set(x, y, z); t.rotation.y = ry || 0; G.add(t); }
  /* esgrafiado segoviano: sillería clara con trama de círculos grises */
  let _esg = null;
  function matEsgrafiado() { if (_esg) return _esg; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#a9a69c'; g.lineWidth = 3;
    for (let x = 0; x <= 128; x += 32) for (let y = 0; y <= 128; y += 32) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 16, y + 16, 6, 0, 7); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return _esg = new THREE.MeshLambertMaterial({ map: t }); }

  /* ================= ALCÁZAR DE SEGOVIA ================= planta OSM 4.611 m², ~130 × 64 m, alargada sobre el espolón entre el Eresma y el Clamores */
  function alcazar() {
    const G = new THREE.Group(), esg = matEsgrafiado(), sil = matPiedra('sillarGranito', 0xf0ede4), oscuro = L(0x22201c);
    // proa al oeste (x−), torre de Juan II al este (x+)
    // cuerpo del palacio: tres crujías con tejados de pizarra muy inclinados
    bloque(G, esg, 52, 16, 28, -8, 0, 0); tejadoPiz(G, 52, 28, 9, -8, 16, 0, 0, 'cuatro');
    bloque(G, esg, 26, 19, 18, -42, 0, 0); tejadoPiz(G, 26, 18, 7, -42, 19, 0, 0, 'cuatro');
    for (let i = 0; i < 7; i++) for (const zz of [14.06, -14.06]) bloque(G, oscuro, 1.2, 2.2, 0.1, -30 + i * 7, 10, zz);
    // torres redondas con chapiteles cónicos de pizarra (la silueta más conocida)
    for (const [x, z, r, h] of [[-56, 0, 4.2, 22], [-50, 8.5, 3.2, 20], [-50, -8.5, 3.2, 20], [-34, 9.5, 2.8, 22], [-34, -9.5, 2.8, 22], [16, 13.5, 3.0, 20], [16, -13.5, 3.0, 20], [-20, 14.5, 2.6, 18], [-20, -14.5, 2.6, 18]]) {
      cilindro(G, esg, r, r + 0.2, h, x, 0, z, 20); cilindro(G, sil, r + 0.4, r + 0.4, 0.5, x, h - 0.5, z, 20); chapitel(G, x, h, z, r + 0.5, r * 2.6); }
    // torre del homenaje en el patio, cuadrada con chapitel piramidal
    bloque(G, esg, 10, 30, 10, -8, 0, 0); tejadoPiz(G, 10, 10, 8, -8, 30, 0, 0, 'cuatro'); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { cilindro(G, esg, 1.2, 1.2, 4, -8 + a * 5, 27, b * 5, 12); chapitel(G, -8 + a * 5, 31, b * 5, 1.4, 3.6); }
    // torre de Juan II al este: maciza, con doce garitones y esgrafiado
    const tx = 33, tw = 20, td = 16, th = 34; bloque(G, esg, tw, th, td, tx, 0, 0); bloque(G, sil, tw + 1.6, 1.0, td + 1.6, tx, th, 0);
    const gar = []; for (const p of bordeRect(tx, 0, tw + 1.2, td + 1.2, (2 * (tw + td)) / 12)) gar.push(p); gar.forEach(p => { cilindro(G, esg, 1.1, 0.6, 3.4, p[0], th - 2.4, p[1], 12); almenado(G, sil, bordeCirc(p[0], p[1], 1.1, 0.7), th + 1.0, false); });
    almenado(G, sil, bordeRect(tx, 0, tw + 1.2, td + 1.2, 1.0), th + 1.0, false); matacan(G, sil, bordeRect(tx, 0, tw + 1.4, td + 1.4, 0.9), th - 1.4);
    for (const y of [10, 17, 24]) for (const zz of [td / 2 + 0.06, -td / 2 - 0.06]) bloque(G, oscuro, 1.4, 2.4, 0.1, tx, y, zz);
    // foso y puente levadizo delante de la torre
    bloque(G, L(0x4e4a40), 10, 0.3, 40, tx + tw / 2 + 7, -0.25, 0); bloque(G, sil, 3, 1, 10, tx + tw / 2 + 7, 0, 0); bloque(G, L(0x5b3a22), 3, 0.3, 4, tx + tw / 2 + 2, 0, 0);
    // patio de armas con muro almenado entre la torre y el palacio
    for (const zz of [14, -14]) { bloque(G, esg, 24, 9, 1.4, 22, 0, zz); almenado(G, sil, bordeRect(22, zz, 24, 1.4, 1.0).filter(p => Math.abs(p[1] - zz) > 0.5 && p[1] * zz > 0), 9, false); }
    bloque(G, L(0x9a917e), 150, 0.06, 80, -5, -0.06, 0);
    G.userData = { params: { tipo: 'Alcázar de Segovia', lugar: '40,9525 · −4,1325 (planta de OSM, 4.611 m², ~130 × 64 m)', partes: 'torre de Juan II con doce garitones y esgrafiado, foso y puente, torre del homenaje, palacio con tejados de pizarra, torres de la proa con chapiteles cónicos' } };
    return G; }

  /* ================= CATEDRAL DE SEGOVIA ================= planta OSM 8.806 m²: cruz latina con girola, torre de ~88 m a los pies, cimborrio con linterna */
  function catSegovia() {
    const G = new THREE.Group(), cal = matPiedra('sillarCaliza', 0xf6e2b6), cal2 = matPiedra('sillarOcre', 0xffefcc), oscuro = L(0x2a241e), pin = new THREE.ConeGeometry(0.45, 3.2, 6);
    const N = 88, A = 46, hN = 30, hL = 18;   // nave central y laterales (x a lo largo)
    bloque(G, cal, N, hN, 15, 0, 0, 0); bloque(G, cal, N, hL, A, 0, 0, 0); tejadoPiz(G, N, 15, 4, 0, hN, 0, 0, 'dos', 'teja');
    for (const zz of [A / 2 - 7.75, -A / 2 + 7.75]) { const t = U.tejado({ w: N, d: 15.5, h: 1.2, forma: 'una', vuelo: 0.2, tipo: 'teja', semilla: 4 }); t.position.set(0, hL, zz); t.rotation.y = zz > 0 ? 0 : Math.PI; G.add(t); }
    // crucero
    bloque(G, cal, 15, hN, A + 14, 14, 0, 0); tejadoPiz(G, A + 14, 15, 4, 14, hN, 0, Math.PI / 2, 'dos', 'teja'); for (const zz of [(A + 14) / 2 + 0.06, -(A + 14) / 2 - 0.06]) { const ro = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), L(0x3a3530)); ro.position.set(14, hN - 9, zz); ro.rotation.y = zz > 0 ? 0 : Math.PI; G.add(ro); }
    // girola semicircular con capillas y bosque de pináculos
    cilindro(G, cal, A / 2, A / 2, hL, N / 2 - 10, 0, 0, 24); cilindro(G, cal, 7.5, 7.5, hN, N / 2, 0, 0, 16); pieza(G, new THREE.ConeGeometry(A / 2 + 0.5, 3, 24), matTex('teja', 4), N / 2 - 10, hL + 1.5, 0); pieza(G, new THREE.ConeGeometry(8, 3.5, 16), matTex('teja', 4), N / 2, hN + 1.75, 0);
    const pins = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; pins.push([N / 2 - 10 + Math.cos(a) * (A / 2 + 0.6), hL + 1.6, Math.sin(a) * (A / 2 + 0.6)]); pins.push([N / 2 + Math.cos(a) * 8.0, hN + 1.6, Math.sin(a) * 8.0]); }
    for (let i = 0; i <= 10; i++) { const x = -N / 2 + 4 + i * (N - 8) / 10; for (const zz of [A / 2 + 0.6, -A / 2 - 0.6, 8.2, -8.2]) pins.push([x, (Math.abs(zz) > 9 ? hL : hN) + 1.6, zz]); }
    instancias(G, pin, cal2, pins); instancias(G, new THREE.BoxGeometry(1.0, hL - 2, 1.6), cal, Array.from({ length: 11 }, (_, i) => [-N / 2 + 4 + i * (N - 8) / 10, (hL - 2) / 2, A / 2 + 0.8]).concat(Array.from({ length: 11 }, (_, i) => [-N / 2 + 4 + i * (N - 8) / 10, (hL - 2) / 2, -A / 2 - 0.8])));
    instancias(G, new THREE.BoxGeometry(0.8, 8, 3.5), cal2, Array.from({ length: 11 }, (_, i) => [-N / 2 + 4 + i * (N - 8) / 10, hL + 4, 9.2]).concat(Array.from({ length: 11 }, (_, i) => [-N / 2 + 4 + i * (N - 8) / 10, hL + 4, -9.2])));   // arbotantes
    for (let i = 0; i < 10; i++) for (const zz of [7.56, -7.56]) bloque(G, oscuro, 2.0, 7, 0.1, -N / 2 + 6 + i * (N - 12) / 9, hL + 3, zz);
    // cimborrio sobre el crucero: tambor, cúpula y linterna
    cilindro(G, cal, 7.5, 7.5, 8, 14, hN, 0, 16); const cu = new THREE.Mesh(new THREE.SphereGeometry(7.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), matTex('pizarra', 2)); cu.position.set(14, hN + 8, 0); cu.castShadow = true; G.add(cu);
    cilindro(G, cal2, 1.8, 1.8, 4, 14, hN + 15, 0, 12); chapitel(G, 14, hN + 19, 0, 2.2, 4);
    // torre a los pies (oeste): cuadrada hasta ~68 m, cuerpo de campanas, cúpula y linterna hasta ~88 m
    const tx = -N / 2 - 7, tb = 15, th = 62; bloque(G, cal, tb, th, tb, tx, 0, 0); bloque(G, cal2, tb + 1, 1.2, tb + 1, tx, th, 0);
    for (const zz of [tb / 2 + 0.06, -tb / 2 - 0.06]) for (const y of [th - 9, th - 20]) { bloque(G, oscuro, 2.4, 5.5, 0.1, tx - 3, y, zz); bloque(G, oscuro, 2.4, 5.5, 0.1, tx + 3, y, zz); }
    const tp = []; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tp.push([tx + a * (tb / 2), th + 3, b * (tb / 2)]); instancias(G, new THREE.ConeGeometry(0.9, 6, 6), cal2, tp);
    cilindro(G, cal, 6.2, 6.6, 8, tx, th + 1.2, 0, 8); const cu2 = new THREE.Mesh(new THREE.SphereGeometry(6.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), matTex('pizarra', 2)); cu2.position.set(tx, th + 9.2, 0); cu2.scale.y = 1.15; G.add(cu2);
    cilindro(G, cal2, 1.6, 1.6, 4.5, tx, th + 16, 0, 8); chapitel(G, tx, th + 20.5, 0, 2.0, 5);
    // portada del Perdón a los pies
    bloque(G, cal2, 8, 14, 1.2, tx - tb / 2 - 0.6, 0, 0, Math.PI / 2); bloque(G, oscuro, 0.2, 6, 3.4, tx - tb / 2 - 1.25, 0, 0);
    bloque(G, L(0x9a917e), 150, 0.06, 90, 0, -0.06, 0);
    G.userData = { params: { tipo: 'Catedral de Segovia', lugar: '40,9502 · −4,1257 (planta de OSM, 8.806 m²)', partes: 'tres naves con arbotantes y pináculos, girola, cimborrio con cúpula y linterna, torre de ~88 m con cuerpo de campanas y cúpula' } };
    return G; }

  /* ================= PALACIO REAL DE LA GRANJA DE SAN ILDEFONSO ================= planta OSM 6.303 m², ~157 × 80 m */
  function granja() {
    const G = new THREE.Group(), rosa = L(0xe9c9b4), gran = matPiedra('sillarGranito', 0xf6f2ea), oscuro = L(0x2f3a44), blanco = L(0xf3efe6);
    const W = 150, h = 15;
    // fachada al jardín: cuerpo largo con pabellón central adelantado y pilastras gigantes
    bloque(G, rosa, W, h, 18, 0, 0, 0); bloque(G, rosa, 34, h + 3, 6, 0, 0, 11);
    const pil = []; for (let i = 0; i <= 34; i++) pil.push([-W / 2 + i * W / 34, h / 2, 9.15]); for (let i = 0; i <= 8; i++) pil.push([-17 + i * 34 / 8, (h + 3) / 2, 14.15]);
    instancias(G, new THREE.BoxGeometry(1.0, 1, 0.4), gran, pil.map(p => [p[0], p[1], p[2], 0, 1, p[1] * 2, 1]));
    for (let i = 0; i < 34; i++) for (const y of [3, 8.5]) bloque(G, oscuro, 1.6, 3.6, 0.1, -W / 2 + (i + 0.5) * W / 34, y - 1, 9.06);
    // balaustrada con jarrones
    bloque(G, gran, W + 1, 1.2, 1.0, 0, h, 8.8); const jar = []; for (let x = -W / 2; x <= W / 2; x += 4.4) jar.push([x, h + 1.6, 8.8]); instancias(G, new THREE.SphereGeometry(0.45, 10, 8), gran, jar);
    bloque(G, gran, 36, 3, 1, 0, h + 3, 13.8); const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 18, 4, 3, 1), rosa); fr.rotation.set(Math.PI / 2, 0, 0); fr.rotation.z = 0; fr.scale.set(1, 1, 0.25); fr.position.set(0, h + 6.6, 13.5); fr.rotation.set(0, 0, 0); G.add(fr); fr.rotation.x = 0; fr.rotation.y = Math.PI / 2; fr.scale.set(0.2, 1, 1);
    tejadoPiz(G, W, 18, 4, 0, h, 0, 0, 'dos', 'pizarra');
    // alas hacia atrás (patio de coches) y colegiata con cúpula y dos torres de chapitel bulboso
    for (const s of [-1, 1]) { bloque(G, rosa, 18, h - 2, 60, s * (W / 2 - 9), 0, -39); tejadoPiz(G, 60, 18, 4, s * (W / 2 - 9), h - 2, -39, Math.PI / 2, 'dos'); }
    const cx = 0, cz = -55; bloque(G, rosa, 30, 20, 40, cx, 0, cz); tejadoPiz(G, 40, 30, 5, cx, 20, cz, Math.PI / 2, 'dos');
    cilindro(G, rosa, 7, 7, 7, cx, 20, cz, 16); const cup = new THREE.Mesh(new THREE.SphereGeometry(7.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), matTex('pizarra', 4)); cup.position.set(cx, 27, cz); cup.scale.y = 1.2; G.add(cup); cilindro(G, blanco, 1.4, 1.4, 3, cx, 35.5, cz, 10); chapitel(G, cx, 38.5, cz, 1.6, 3);
    for (const s of [-1, 1]) { const x = cx + s * 11, z = cz + 22; bloque(G, rosa, 7, 30, 7, x, 0, z); bloque(G, oscuro, 1.6, 3, 0.1, x, 24, z + 3.56);
      const b = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), matTex('pizarra', 4)); b.position.set(x, 32.5, z); b.scale.y = 0.9; G.add(b); chapitel(G, x, 34.6, z, 1.2, 4.5); }
    // parterre y fuente delante de la fachada del jardín
    bloque(G, L(0x6f8a4a), 120, 0.06, 50, 0, 0, 45); const fu = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 0.8, 32), gran); fu.position.set(0, 0.4, 45); G.add(fu); const ag = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 0.1, 32), new THREE.MeshLambertMaterial({ color: 0x4f8fa8 })); ag.position.set(0, 0.8, 45); G.add(ag);
    cilindro(G, gran, 0.8, 1.2, 4, 0, 0.8, 45, 12);
    bloque(G, L(0xb9b09c), 190, 0.06, 160, 0, -0.06, -10);
    G.userData = { params: { tipo: 'Palacio Real de La Granja de San Ildefonso', lugar: '40,8976 · −4,0048 (planta de OSM, 6.303 m², ~157 × 80 m)', partes: 'fachada al jardín con pabellón central y pilastras gigantes, balaustrada con jarrones, alas del patio, colegiata con cúpula y dos torres, parterre con fuente' } };
    return G; }


  /* ---------- MADRID CENTRO ---------- */
  const piedraBlanca = () => matPiedra('sillarBlanco', 0xffffff), granitoGris = () => matPiedra('sillarGranito', 0xf4f2ee);
  function columnata(G, mat, x0, x1, z, y, h, paso, r, ry) { const L2 = [], n = Math.round(Math.abs(x1 - x0) / paso); for (let i = 0; i <= n; i++) L2.push([x0 + (x1 - x0) * i / n, y + h / 2, z]);
    if (ry) { const c = Math.cos(ry), s2 = Math.sin(ry); L2.forEach(q => { const X = q[0], Z = q[2]; q[0] = X * c + Z * s2; q[2] = -X * s2 + Z * c; }); } instancias(G, new THREE.CylinderGeometry(r, r * 1.1, h, 12), mat, L2); }
  function huecos(G, w, x0, z, y, n, hw, hh, ry) { const m = L(0x2f3a44); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w / n; const b = caja(hw, hh, 0.1, m, 0, 0, 0); b.position.set(ry ? z : x, y, ry ? x : z); if (ry) b.rotation.y = Math.PI / 2; G.add(b); } }

  /* Palacio Real: bloque cuadrado de ~131 m con patio, basamento almohadillado, columnas y pilastras gigantes, balaustrada con estatuas; plaza de la Armería al sur */
  function palacioReal() {
    const G = new THREE.Group(), pb = piedraBlanca(), gg = granitoGris(), S = 131, h = 30, bh = 9;
    for (const [w, d, x, z] of [[S, 26, 0, S / 2 - 13], [S, 26, 0, -S / 2 + 13], [26, S - 52, S / 2 - 13, 0], [26, S - 52, -S / 2 + 13, 0]]) { bloque(G, gg, w, bh, d, x, 0, z); bloque(G, pb, w, h - bh, d, x, bh, z); }
    // resaltos de esquina y del centro en cada fachada
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bloque(G, pb, 18, h + 2, 18, x * (S / 2 - 8), 0, z * (S / 2 - 8));
    for (const [w, d, x, z] of [[44, 3, 0, S / 2 + 1.5], [44, 3, 0, -S / 2 - 1.5], [3, 44, S / 2 + 1.5, 0], [3, 44, -S / 2 - 1.5, 0]]) bloque(G, pb, w, h, d, x, 0, z);
    // columnas gigantes en los resaltos centrales y pilastras en el resto
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const g = new THREE.Group(); columnata(g, pb, -20, 20, S / 2 + 3.6, bh, h - bh - 2, 4.4, 0.7); instancias(g, new THREE.BoxGeometry(1.1, h - bh - 2, 0.5), pb, Array.from({ length: 20 }, (_, i) => [-S / 2 + 20 + i * 4.6 * (i < 10 ? 1 : 1) + (i >= 10 ? 44 : 0) - (i >= 10 ? 46 : 0), bh + (h - bh - 2) / 2, S / 2 + 0.3]).filter(q => Math.abs(q[0]) > 23 && Math.abs(q[0]) < S / 2 - 17));
      for (const y of [bh + 4, bh + 13]) huecos(g, S - 40, -S / 2 + 20, S / 2 + 0.06, y, 22, 1.8, 4.2); huecos(g, S - 40, -S / 2 + 20, S / 2 + 0.06, 4, 22, 1.6, 3.2);
      g.rotation.y = ry; G.add(g); }
    // cornisa, balaustrada y estatuas (instanciadas) sobre todo el perímetro
    for (const [w, d, x, z] of [[S + 4, 2.2, 0, S / 2 + 1], [S + 4, 2.2, 0, -S / 2 - 1], [2.2, S + 4, S / 2 + 1, 0], [2.2, S + 4, -S / 2 - 1, 0]]) { bloque(G, pb, w, 1.2, d, x, h, z); bloque(G, pb, w * (d > 2 ? 1 : 1), 1.6, d > 2.1 ? 0.6 : d, x, h + 1.2, z); }
    instancias(G, new THREE.CylinderGeometry(0.45, 0.55, 2.6, 8), pb, bordeRect(0, 0, S + 2, S + 2, 6).map(p => [p[0], h + 4.1, p[1]]));
    bloque(G, L(0xd9d2c2), S - 52, 0.1, S - 52, 0, 0, 0);
    // plaza de la Armería al sur con verja
    bloque(G, L(0xcfc6b2), S + 20, 0.06, 100, 0, -0.04, S / 2 + 50); for (let x = -S / 2; x <= S / 2; x += 0.3) G.add(caja(0.05, 2.2, 0.05, L(0x2b2b2b), x, 1.1, S / 2 + 100)); for (let x = -S / 2; x <= S / 2; x += 8) bloque(G, pb, 1.2, 3.2, 1.2, x, 0, S / 2 + 100);
    G.userData = { params: { tipo: 'Palacio Real de Madrid', lugar: '40,4180 · −3,7144 (planta de OSM)', partes: 'cuadrado de ~131 m con patio, basamento de granito, columnas y pilastras gigantes, balaustrada con estatuas, plaza de la Armería con verja' } };
    return G; }

  /* Catedral de la Almudena: fachada principal frente al Palacio (dos torres y pórtico), cúpula con linterna sobre el crucero */
  function almudena() {
    const G = new THREE.Group(), pb = piedraBlanca(), gg = granitoGris(), N = 104, A = 30, h = 26;
    bloque(G, pb, N, h, A, 0, 0, 0); bloque(G, pb, 26, h, 70, 14, 0, 0); tejadoPiz(G, N, A, 5, 0, h, 0, 0, 'dos'); tejadoPiz(G, 70, 26, 5, 14, h, 0, Math.PI / 2, 'dos');
    cilindro(G, pb, A / 2, A / 2, h, N / 2, 0, 0, 24);
    // dos torres de la fachada (al norte, frente al Palacio) y pórtico de columnas pareadas
    for (const s of [-1, 1]) { const x = -N / 2 + 7, z = s * 16; bloque(G, pb, 13, 48, 13, x, 0, z); bloque(G, pb, 10, 7, 10, x, 48, z); const c = new THREE.Mesh(new THREE.SphereGeometry(4.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), matTex('pizarra', 6)); c.position.set(x, 55, z); G.add(c); chapitel(G, x, 59.5, z, 1.2, 4); huecos(G, 6, -3, z + s * 6.56, 40, 2, 1.6, 5, 0); }
    columnata(G, pb, -14, 14, 0, 0, 16, 2.8, 0.85, Math.PI / 2); G.children[G.children.length - 1].position.x = -N / 2 - 4; bloque(G, pb, 6, 3, 32, -N / 2 - 4, 16, 0);
    // cúpula sobre el crucero: tambor con columnas, cúpula de pizarra y linterna
    cilindro(G, pb, 11, 11, 10, 14, h + 5, 0, 24); instancias(G, new THREE.CylinderGeometry(0.5, 0.5, 9, 8), pb, bordeCirc(14, 0, 11.4, 2.6).map(p => [p[0], h + 9.5, p[1]]));
    const cu = new THREE.Mesh(new THREE.SphereGeometry(11.4, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), matTex('pizarra', 6)); cu.position.set(14, h + 15, 0); cu.scale.y = 1.1; G.add(cu);
    cilindro(G, pb, 2.6, 2.6, 6, 14, h + 27, 0, 12); chapitel(G, 14, h + 33, 0, 3, 4);
    bloque(G, L(0xcfc6b2), 160, 0.06, 110, 0, -0.04, 0);
    G.userData = { params: { tipo: 'Catedral de la Almudena', lugar: '40,4156 · −3,7146 (planta de OSM)', partes: 'fachada con dos torres y pórtico frente al Palacio Real, crucero con cúpula de tambor columnado y linterna, ábside' } };
    return G; }

  /* Museo del Prado (edificio Villanueva): fachada larga de ladrillo y granito, pórtico dórico central (puerta de Velázquez), rotondas a los extremos */
  function prado() {
    const G = new THREE.Group(), lad = matPiedra('ladrilloRojo', 0xffffff), gg = granitoGris(), W = 200, D = 40, h = 17;
    bloque(G, lad, W, h, D, 0, 0, 0); bloque(G, gg, W + 0.4, 1.4, D + 0.4, 0, 0, 0); bloque(G, gg, W + 1, 1.6, D + 1, 0, h - 1.6, 0); tejadoPiz(G, W, D, 3, 0, h, 0, 0, 'cuatro', 'teja');
    const g = new THREE.Group(); instancias(g, new THREE.BoxGeometry(1.0, h - 3, 0.4), gg, Array.from({ length: 34 }, (_, i) => [-W / 2 + 3 + i * (W - 6) / 33, 1.4 + (h - 3) / 2, D / 2 + 0.2]));
    huecos(g, W - 10, -W / 2 + 5, D / 2 + 0.06, 10, 32, 1.6, 3.6); for (let i = 0; i < 32; i++) { const x = -W / 2 + 5 + (i + 0.5) * (W - 10) / 32; const n = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 12, 1, false, 0, Math.PI), L(0x2f3a44)); n.rotation.x = Math.PI / 2; n.position.set(x, 4.5, D / 2 + 0.08); g.add(n); }
    G.add(g);
    // pórtico central dórico con frontón plano y escalinata
    bloque(G, gg, 34, h + 2, 10, 0, 0, D / 2 + 5); columnata(G, gg, -14, 14, D / 2 + 10.4, 1.4, 12, 4.6, 0.95); bloque(G, gg, 34, 2.6, 3, 0, 13.4, D / 2 + 10.2);
    for (let k = 0; k < 4; k++) bloque(G, gg, 34, 0.35, 2.4 - k * 0.5, 0, k * 0.35, D / 2 + 11.5 + 1 - k * 0.3);
    for (const s of [-1, 1]) { cilindro(G, lad, 11, 11, h, s * (W / 2 + 2), 0, 0, 20); pieza(G, new THREE.ConeGeometry(11.5, 3, 20), matTex('teja', 8), s * (W / 2 + 2), h + 1.5, 0); columnata(G, gg, -6, 6, 0, 1.4, 11, 3, 0.6, s > 0 ? -Math.PI / 2 : Math.PI / 2); G.children[G.children.length - 1].position.set(s * (W / 2 + 13.2), 0, 0); }
    bloque(G, L(0x6f8a4a), W + 40, 0.06, 30, 0, 0, D / 2 + 30); bloque(G, L(0xcfc6b2), W + 60, 0.06, D + 80, 0, -0.04, 10);
    G.userData = { params: { tipo: 'Museo del Prado (edificio Villanueva)', lugar: '40,4139 · −3,6922 (planta de OSM, ~212 × 72 m)', partes: 'fachada de ladrillo con pilastras y hornacinas de granito, pórtico dórico central (puerta de Velázquez), rotondas a los extremos, jardín delante' } };
    return G; }

  /* Banco de España: esquina de Cibeles con chaflán y reloj, piedra clara, balaustrada; manzana completa de ~160 × 150 m */
  function bancoEspana() {
    const G = new THREE.Group(), pb = piedraBlanca(), gg = granitoGris(), h = 24, S = 150;
    bloque(G, pb, S, h, 30, 0, 0, S / 2 - 15); bloque(G, pb, 30, h, S - 30, S / 2 - 15, 0, -15); bloque(G, pb, S, h - 4, S - 30, -10, 0, -15); tejadoPiz(G, S, S, 6, 0, h, 0, 0, 'cuatro', 'pizarra');
    // chaflán de la esquina con cúpula y reloj
    pieza(G, new THREE.CylinderGeometry(14, 14, h + 6, 8, 1, false, 0, Math.PI / 2), pb, S / 2 - 14, (h + 6) / 2, S / 2 - 14); const cu = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8, 0, Math.PI / 2, 0, Math.PI / 2), matTex('pizarra', 5)); cu.position.set(S / 2 - 14, h + 6, S / 2 - 14); G.add(cu);
    const rel = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), L(0xf5f1e6)); rel.position.set(S / 2 - 4, h + 2, S / 2 - 4); rel.rotation.y = Math.PI / 4; G.add(rel);
    for (const ry of [0, Math.PI / 2]) { const g = new THREE.Group(); bloque(g, gg, S, 6, 0.4, 0, 0, S / 2 + 0.2); huecos(g, S - 30, -S / 2 + 5, S / 2 + 0.45, 3, 16, 2.2, 3.4); for (const y of [9, 15, 20]) huecos(g, S - 30, -S / 2 + 5, S / 2 + 0.06, y, 16, 1.8, 3.4);
      instancias(g, new THREE.BoxGeometry(0.8, h - 7, 0.3), pb, Array.from({ length: 17 }, (_, i) => [-S / 2 + 5 + i * (S - 30) / 16, 6 + (h - 7) / 2, S / 2 + 0.15])); bloque(g, pb, S, 1.6, 1.4, 0, h, S / 2); g.rotation.y = ry; if (ry) g.position.set(0, 0, 0); G.add(g); }
    bloque(G, L(0xcfc6b2), S + 30, 0.06, S + 30, 0, -0.04, 0);
    G.userData = { params: { tipo: 'Banco de España', lugar: '40,4181 · −3,6952 (planta de OSM, ~164 × 152 m)', partes: 'manzana con fachadas de piedra, basamento de granito, pilastras y balaustrada; chaflán de Cibeles con cúpula y reloj' } };
    return G; }

  /* Edificio Telefónica (Gran Vía 28): rascacielos escalonado de ~89 m con remates barrocos */
  function telefonica() {
    const G = new THREE.Group(), pb = matPiedra('sillarCaliza', 0xf7f0e0), gg = granitoGris();
    const cuerpos = [[36, 30, 34], [30, 25, 14], [22, 18, 12], [14, 12, 10], [9, 9, 9]]; let y = 0;
    cuerpos.forEach(([w, d, h], k) => { bloque(G, k ? pb : gg, w, h, d, 0, y, 0); for (let i = 0; i < Math.floor(h / 3.4); i++) huecos(G, w - 2, -w / 2 + 1, d / 2 + 0.06, y + 1.8 + i * 3.4, Math.round(w / 3), 1.4, 2.0);
      bloque(G, pb, w + 1, 0.8, d + 1, 0, y + h, 0); if (k) instancias(G, new THREE.ConeGeometry(0.5, 2.6, 6), pb, bordeRect(0, 0, w, d, w / 2).map(p => [p[0], y + h + 2, p[1]])); y += h + 0.8; });
    pieza(G, new THREE.CylinderGeometry(0.3, 0.5, 6, 8), pb, 0, y + 3, 0);
    G.userData = { params: { tipo: 'Edificio Telefónica (Gran Vía 28)', alto: 'unos 89 m', partes: 'cuerpos escalonados con remates barrocos y mástil' } };
    return G; }

  /* Estadio Santiago Bernabéu (reforma): caja ovalada con piel de lamas metálicas y cubierta retráctil */
  function bernabeu() {
    const G = new THREE.Group(), lam = L(0xc9ccce), W = 230, D = 180, h = 46;
    const sh = new THREE.Shape(); sh.absellipse(0, 0, W / 2, D / 2, 0, Math.PI * 2, false, 0); const hole = new THREE.Path(); hole.absellipse(0, 0, W / 2 - 22, D / 2 - 22, 0, Math.PI * 2, true, 0); sh.holes.push(hole);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 48 }); eg.rotateX(-Math.PI / 2); const m = new THREE.Mesh(eg, lam); m.castShadow = m.receiveShadow = true; G.add(m);
    const lamas = []; for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2; lamas.push([Math.cos(a) * (W / 2 + 0.6), h / 2, Math.sin(a) * (D / 2 + 0.6), -a + Math.PI / 2, 1, h, 1]); } instancias(G, new THREE.BoxGeometry(1.4, 1, 0.5), L(0xe3e5e6), lamas);
    const cub = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.2, 48), L(0xdadcdd)); cub.scale.set(W / 2 - 4, 1, D / 2 - 4); cub.position.y = h + 0.6; G.add(cub);
    const campo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.2, 48), L(0x3f8a3a)); campo.scale.set(W / 2 - 22, 1, D / 2 - 22); campo.position.y = 0.1; G.add(campo);
    bloque(G, L(0xcfc6b2), W + 40, 0.06, D + 40, 0, -0.04, 0);
    G.userData = { params: { tipo: 'Estadio Santiago Bernabéu', medidas: '~230 × 180 m, ~46 m de alto', partes: 'piel de lamas metálicas y cubierta retráctil (aquí cerrada)' } };
    return G; }

  /* Templo de Debod: templo egipcio con dos puertas (pilonos) delante y estanque */
  function debod() {
    const G = new THREE.Group(), are = matPiedra('sillarOcre', 0xf2dcae);
    bloque(G, are, 12, 7, 20, 0, 0, -6); bloque(G, are, 13, 0.8, 21, 0, 7, -6); bloque(G, L(0x2a241e), 2.2, 4, 0.1, 0, 0, 4.06);
    for (const z of [12, 22]) { bloque(G, are, 1.6, 6, 1.6, -2.3, 0, z); bloque(G, are, 1.6, 6, 1.6, 2.3, 0, z); bloque(G, are, 6.4, 1.2, 1.8, 0, 6, z); }
    bloque(G, L(0xcfc6b2), 60, 0.06, 90, 0, -0.06, 6); bloque(G, L(0x5f8fa8), 26, 0.12, 70, 0, 0, 6); for (const [w, d, x, z] of [[28, 1, 0, -29.5], [28, 1, 0, 41.5], [1, 72, -13.5, 6], [1, 72, 13.5, 6]]) bloque(G, are, w, 0.5, d, x, 0, z);
    bloque(G, are, 14, 0.4, 32, 0, 0, 0);
    G.userData = { params: { tipo: 'Templo de Debod', lugar: '40,4240 · −3,7178 (planta de OSM)', partes: 'templo con dos pilonos delante, sobre su estanque' } };
    return G; }


  /* Real Monasterio de El Escorial: rectángulo de granito de ~207 × 161 m, cuatro torres de esquina con chapitel de pizarra, basílica con cúpula y dos torres, patios y lonja */
  function escorial() {
    const G = new THREE.Group(), gr = matPiedra('sillarGranito', 0xe9e8e4), oscuro = L(0x2a2f34), W = 207, D = 161, h = 20;
    // perímetro de crujías y crujías interiores (la parrilla de patios)
    for (const [w, d, x, z] of [[W, 14, 0, D / 2 - 7], [W, 14, 0, -D / 2 + 7], [14, D, W / 2 - 7, 0], [14, D, -W / 2 + 7, 0], [W, 12, 0, 18], [12, D, -40, 0], [12, D, 40, 0], [12, 60, 0, -40]]) { bloque(G, gr, w, h, d, x, 0, z); tejadoPiz(G, w, d, 3.5, x, h, z, 0, 'cuatro'); }
    for (const [w, x, z, ry] of [[W, 0, D / 2, 0], [W, 0, -D / 2, Math.PI], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, -Math.PI / 2]]) { const g = new THREE.Group(); for (const y of [2.5, 7, 11.5, 16]) huecos(g, w - 20, -w / 2 + 10, 0.06, y, Math.round(w / 4.4), 1.2, 1.8); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); }
    // torres de esquina con chapitel, bola y cruz
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = a * (W / 2 - 6), z = b * (D / 2 - 6); bloque(G, gr, 14, h + 16, 14, x, 0, z); bloque(G, gr, 15, 1, 15, x, h + 16, z);
      pieza(G, new THREE.ConeGeometry(9, 14, 4), matTex('pizarra', 9), x, h + 24, z); G.children[G.children.length - 1].rotation.y = Math.PI / 4; pieza(G, new THREE.SphereGeometry(0.9, 10, 8), L(0xc9a43c), x, h + 31.8, z); bloque(G, L(0x333333), 0.2, 3, 0.2, x, h + 32.6, z); }
    // fachada principal (oeste, x−) con portada central
    bloque(G, gr, 4, h + 8, 30, -W / 2 - 1.8, 0, 0); columnata(G, gr, -10, 10, 0, 0, 12, 4, 0.6, Math.PI / 2); G.children[G.children.length - 1].position.x = -W / 2 - 4.2; bloque(G, oscuro, 0.2, 6, 4, -W / 2 - 4, 0, 0);
    // basílica: cuerpo, cúpula de tambor con linterna, y dos torres en la fachada del patio de los Reyes
    const bx = 20, bz = -20; bloque(G, gr, 60, 30, 50, bx, 0, bz); tejadoPiz(G, 60, 50, 6, bx, 30, bz, 0, 'cuatro');
    cilindro(G, gr, 12, 12, 14, bx, 30, bz, 24); instancias(G, new THREE.CylinderGeometry(0.6, 0.6, 12, 8), gr, bordeCirc(bx, bz, 12.4, 3.2).map(p => [p[0], 37, p[1]]));
    const cu = new THREE.Mesh(new THREE.SphereGeometry(12.3, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), matTex('pizarra', 9)); cu.position.set(bx, 44, bz); cu.scale.y = 1.15; G.add(cu); cilindro(G, gr, 2.8, 2.8, 7, bx, 57.5, bz, 12); chapitel(G, bx, 64.5, bz, 3.2, 5);
    for (const s2 of [-1, 1]) { const x = bx - 26, z = bz + s2 * 20; bloque(G, gr, 10, 48, 10, x, 0, z); pieza(G, new THREE.ConeGeometry(6.5, 10, 4), matTex('pizarra', 9), x, 53, z); G.children[G.children.length - 1].rotation.y = Math.PI / 4; pieza(G, new THREE.SphereGeometry(0.7, 10, 8), L(0xc9a43c), x, 58.6, z); }
    // lonja con su pretil al norte y oeste
    bloque(G, L(0xcfcbc0), W + 70, 0.06, D + 70, -10, -0.04, 10); bloque(G, gr, W + 50, 1.0, 1.2, -10, 0, D / 2 + 34); bloque(G, gr, 1.2, 1.0, D + 60, -W / 2 - 38, 0, 10);
    G.userData = { params: { tipo: 'Real Monasterio de San Lorenzo de El Escorial', lugar: '40,5890 · −4,1479 (planta de OSM)', partes: 'rectángulo de granito de ~207 × 161 m con parrilla de patios, cuatro torres de esquina con chapitel, bola y cruz, basílica con cúpula y dos torres, portada principal y lonja' } };
    return G; }

  /* Castillos de Guadalajara */
  function torija() {   // cuadrado con cubos redondos en las esquinas y torre del homenaje exenta, restaurado
    const G = new THREE.Group(), cz = matPiedra('calizaTosca', 0xfff2d6), S = 36, h = 13;
    for (const [w, d, x, z] of [[S, 2.4, 0, S / 2], [S, 2.4, 0, -S / 2], [2.4, S, S / 2, 0], [2.4, S, -S / 2, 0]]) bloque(G, cz, w, h, d, x, 0, z);
    almenado(G, cz, bordeRect(0, 0, S, S, 1.0), h, false); matacan(G, cz, bordeRect(0, 0, S + 1, S + 1, 0.9), h - 1.2);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { cilindro(G, cz, 3.6, 3.9, h + 3, a * S / 2, 0, b * S / 2, 20); almenado(G, cz, bordeCirc(a * S / 2, b * S / 2, 3.7, 0.9), h + 3, false); }
    const hx = -S / 2 + 9, hz = -S / 2 + 9; bloque(G, cz, 13, 26, 13, hx, 0, hz); matacan(G, cz, bordeRect(hx, hz, 14, 14, 0.9), 24.6); bloque(G, cz, 14.4, 0.6, 14.4, hx, 25.4, hz); almenado(G, cz, bordeRect(hx, hz, 14, 14, 1.0), 26, false);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { cilindro(G, cz, 1.0, 0.5, 3, hx + a * 6.8, 22.5, hz + b * 6.8, 10); almenado(G, cz, bordeCirc(hx + a * 6.8, hz + b * 6.8, 1.0, 0.6), 25.5, false); }
    bloque(G, L(0x2a241e), 3, 4.2, 0.2, 0, 0, S / 2 + 1.25); bloque(G, L(0xb8a878), S + 30, 0.06, S + 30, 0, -0.04, 0);
    G.userData = { params: { tipo: 'Castillo de Torija', lugar: '40,7431 · −3,0315 (planta de OSM, 1.111 m²)', partes: 'recinto cuadrado con cubos redondos en las esquinas y torre del homenaje con garitas' } };
    return G; }
  function jadraque() {   // largo y estrecho sobre el cerro, con cubos redondos y cuadrados y torre del homenaje
    const G = new THREE.Group(), cz = matPiedra('calizaTosca', 0xf7e6c6), Lg = 128, A = 36, h = 11, r = rng(5);
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10, x = -Lg / 2 + t * Lg, an = A * (0.55 + 0.45 * Math.sin(Math.PI * t)); pts.push([x, an / 2]); } const lado = s => pts.map(([x, a]) => [x, s * a]);
    for (const s2 of [1, -1]) { const P = lado(s2); for (let i = 1; i < P.length; i++) { const [x0, z0] = P[i - 1], [x1, z1] = P[i], Lx = Math.hypot(x1 - x0, z1 - z0); bloque(G, cz, Lx + 0.6, h, 2.2, (x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
      if (i % 2 === 0) { if (r() < 0.6) cilindro(G, cz, 2.8, 3.0, h + 2.5, x1, 0, z1, 16); else bloque(G, cz, 5.5, h + 2.5, 5.5, x1, 0, z1); } } }
    for (const x of [-Lg / 2, Lg / 2]) { bloque(G, cz, 2.4, h, A * 0.55, x, 0, 0); cilindro(G, cz, 3.2, 3.4, h + 3, x, 0, A * 0.27, 16); cilindro(G, cz, 3.2, 3.4, h + 3, x, 0, -A * 0.27, 16); }
    almenado(G, cz, lado(1).concat(lado(-1)).map(([x, z]) => [x, z, 0]), h, false);
    bloque(G, cz, 14, 21, 14, 20, 0, 0); almenado(G, cz, bordeRect(20, 0, 14, 14, 1.0), 21, false); bloque(G, cz, 30, 9, 12, -12, 0, 2); tejadoPiz(G, 30, 12, 2.5, -12, 9, 2, 0, 'dos', 'tejaVieja');
    // cerro: cono suave bajo el castillo
    const ce = new THREE.Mesh(new THREE.CylinderGeometry(70, 110, 14, 24), L(0x9c8f6a)); ce.scale.z = 0.5; ce.position.y = -7; G.add(ce);
    G.userData = { params: { tipo: 'Castillo de Jadraque («castillo del Cid»)', lugar: '40,9182 · −2,9346 (planta de OSM, ~133 × 45 m)', partes: 'recinto alargado sobre el cerro con cubos redondos y cuadrados, torre del homenaje y palacio' } };
    return G; }
  function atienza() {   // ruinas sobre la peña: lienzos rotos, aljibe y la torre del homenaje en pie
    const G = new THREE.Group(), cz = matPiedra('calizaTosca', 0xeed9b4), r = rng(9), roca = new THREE.MeshLambertMaterial({ color: 0xb9a47e, flatShading: true });
    const pe = new THREE.IcosahedronGeometry(1, 3), pp = pe.attributes.position; for (let i = 0; i < pp.count; i++) { const X = pp.getX(i), Y = pp.getY(i), Z = pp.getZ(i), k = 0.85 + 0.15 * Math.sin(X * 7.3 + Y * 3.1) * Math.cos(Z * 5.7 - X * 2.2) + 0.08 * Math.sin(Y * 13 + Z * 11); pp.setXYZ(i, X * k, Y * k, Z * k); } pe.computeVertexNormals();
    const peña = new THREE.Mesh(pe, roca); peña.scale.set(85, 34, 21); peña.position.y = -14; peña.castShadow = peña.receiveShadow = true; G.add(peña);
    const y0 = 6; for (let i = 0; i < 13; i++) { const x = -60 + i * 10, hh = 7 + (r() < 0.3 ? 1 : entre9(r, 2, 5)), zz = 11 * Math.sqrt(Math.max(0, 1 - (x / 80) ** 2)); for (const z of [-zz, zz]) if (r() < 0.75) bloque(G, cz, 9.4, hh, 1.8, x, y0, z); }
    bloque(G, cz, 11, 28, 10, 48, y0, 0); almenado(G, cz, bordeRect(48, 0, 11, 10, 1.0).filter(() => r() < 0.7), y0 + 28, false); for (const y of [y0 + 18, y0 + 23]) bloque(G, L(0x2a241e), 0.9, 1.6, 0.1, 48, y, 5.06);
    bloque(G, cz, 8, 13, 6, -30, y0, 0);
    G.userData = { params: { tipo: 'Castillo de Atienza', lugar: '41,2003 · −2,8741 (planta de OSM, ~160 × 40 m)', partes: 'ruinas sobre la peña: lienzos rotos, aljibe y torre del homenaje en pie' } };
    return G; }
  const entre9 = (r, a, b) => a + (b - a) * r();

  const MONU = {
    escorial: ['Monasterio de El Escorial', escorial],
    torija: ['Castillo de Torija', torija],
    jadraque: ['Castillo de Jadraque', jadraque],
    atienza: ['Castillo de Atienza', atienza],
    palacioReal: ['Palacio Real de Madrid', palacioReal],
    almudena: ['Catedral de la Almudena', almudena],
    prado: ['Museo del Prado', prado],
    bancoEspana: ['Banco de España', bancoEspana],
    telefonica: ['Edificio Telefónica', telefonica],
    bernabeu: ['Estadio Santiago Bernabéu', bernabeu],
    debod: ['Templo de Debod', debod],
    alcazar: ['Alcázar de Segovia', alcazar],
    catSegovia: ['Catedral de Segovia', catSegovia],
    granja: ['Palacio de La Granja', granja],
    paular: ['Monasterio de El Paular (Rascafría)', paular],
    manzanares: ['Castillo de Manzanares el Real', manzanares],
    catedralSig: ['Catedral de Sigüenza (v324, la de referencia)', () => { const G = V.grupoSingular(V.geoCatedralSig()); G.userData = { params: { tipo: 'Catedral de Sigüenza', origen: 'pieza a mano v324 (referencia de calidad)' } }; return G; }]
  };
  EG.monumentos = { MONU, util: { matPiedra, pieza, bloque, cilindro, instancias, bordeRect, bordeCirc, almenado, matacan, arqueria, BOLA } };
  EG.CATEGORIAS.push({ id: 'monumentos', nombre: 'Monumentos', desc: 'Monumentos hechos a mano con su planta real de OSM, al nivel de la catedral de Sigüenza. Se van añadiendo: sierra, Segovia y La Granja, Madrid centro, El Escorial y Guadalajara.',
    zonas: Object.entries(MONU).map(([k, v]) => [k, v[0]]), unica: Object.keys(MONU), separacion: 120, columnas: 1, crear: (s, z) => (MONU[z] || MONU.manzanares)[1](), etiquetas: {} });
})(window.EdificiosGen);
/* Fuentes de Madrid y Palacio de Cristal (2-dic, petición de Carlos: «el palacio de cristal, fuentes como cibeles, neptuno y alguna más se pueden mejorar»).
   Sustituyen a las de la v286, hechas con cajas: aquí con formas torneadas, figuras redondeadas, ruedas de verdad y chorros curvos. */
(function (EG) {
  'use strict';
  const U = EG.util, M2 = EG.monumentos, { bloque, cilindro, instancias, pieza, matPiedra, bordeCirc } = M2.util, L = c => new THREE.MeshLambertMaterial({ color: c });
  const marmol = () => matPiedra('sillarBlanco', 0xffffff), MARMOL = L(0xefebe2), BRONCE = L(0x4f5a46), DORADO = L(0xc9a43c), GRANITO = L(0xa29d93), ROCA = new THREE.MeshLambertMaterial({ color: 0x9c968a, flatShading: true });
  const AGUA = new THREE.MeshLambertMaterial({ color: 0x5e9fb8, transparent: true, opacity: 0.85 }), CHORRO = new THREE.MeshLambertMaterial({ color: 0xe4f1f6, transparent: true, opacity: 0.6 });
  const add = (G, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) m.scale.set(sx, sy || sx, sz || sx); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const esfera = (G, mat, r, x, y, z, sx, sy, sz) => add(G, new THREE.SphereGeometry(r, 16, 12), mat, x, y, z, 0, 0, 0, sx || 1, sy || 1, sz || 1);
  const capsula = (G, mat, r, lg, x, y, z, rx, ry, rz) => add(G, new THREE.CapsuleGeometry(r, lg, 4, 10), mat, x, y, z, rx, ry, rz);
  const tubo = (G, mat, pts, r, r2) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); if (r2 == null) { G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, r, 8, false), mat)); return; } const n = 10; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); esfera(G, mat, r + (r2 - r) * i / n, p.x, p.y, p.z); } };
  /* taza torneada (pila redonda con borde moldurado) */
  function taza(G, mat, r, h, y, conAgua) { const pts = [[0, 0], [r * 0.98, 0], [r, h * 0.15], [r * 1.04, h * 0.85], [r * 1.08, h], [r * 0.94, h], [r * 0.92, h * 0.3], [0, h * 0.3]].map(([a, b]) => new THREE.Vector2(a, b));
    add(G, new THREE.LatheGeometry(pts, 40), mat, 0, y, 0); if (conAgua) add(G, new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.05, 40), AGUA, 0, y + h * 0.85, 0); }
  function chorros(G, y0, R, n, alto, haciaDentro) { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R, d = haciaDentro ? -1 : 1; tubo(G, CHORRO, [[x, y0, z], [x * (1 - 0.15 * d), y0 + alto, z * (1 - 0.15 * d)], [x * (1 - 0.3 * d), y0 + alto * 0.4, z * (1 - 0.3 * d)], [x * (1 - 0.38 * d), y0, z * (1 - 0.38 * d)]], 0.05); } }
  function rocas(G, R, y0, n, s) { let q = s; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + r() * 0.4, rr = R * (0.6 + r() * 0.35); add(G, new THREE.DodecahedronGeometry(0.9 + r() * 0.7, 0), ROCA, Math.cos(a) * rr, y0 + 0.4, Math.sin(a) * rr, r(), r(), r(), 1 + r() * 0.6, 0.7 + r() * 0.5, 1 + r() * 0.4); } }

  /* animales y figuras */
  function leon(mat) { const g = new THREE.Group(); capsula(g, mat, 0.55, 1.6, 0, 1.25, 0, 0, 0, Math.PI / 2);   // cuerpo
    esfera(g, mat, 0.85, 1.25, 1.75, 0, 1, 1.05, 0.95); esfera(g, mat, 0.48, 1.75, 1.95, 0, 1.15, 1, 0.9); esfera(g, mat, 0.22, 2.18, 1.82, 0, 1.2, 0.9, 1);   // melena, cabeza, hocico
    for (const [x, z] of [[0.9, 0.32], [0.9, -0.32], [-0.9, 0.3], [-0.9, -0.3]]) capsula(g, mat, 0.17, 0.75, x, 0.5, z);
    tubo(g, mat, [[-1.3, 1.3, 0], [-1.9, 1.0, 0.1], [-2.1, 0.6, 0.25]], 0.07); esfera(g, mat, 0.14, -2.12, 0.55, 0.28); return g; }
  function caballoMarino(mat) { const g = new THREE.Group(); esfera(g, mat, 0.6, 0.4, 1.4, 0, 1.3, 1, 0.85); capsula(g, mat, 0.3, 0.9, 0.95, 2.1, 0, 0, 0, -0.6);   // pecho y cuello
    capsula(g, mat, 0.22, 0.6, 1.45, 2.55, 0, 0, 0, -1.4); esfera(g, mat, 0.1, 1.35, 2.85, 0.13); esfera(g, mat, 0.1, 1.35, 2.85, -0.13);   // cabeza y orejas
    for (const z of [0.25, -0.25]) { capsula(g, mat, 0.12, 0.6, 1.0, 0.95, z, 0, 0, 0.7); capsula(g, mat, 0.1, 0.45, 1.35, 0.55, z, 0, 0, -0.4); }
    tubo(g, mat, [[-0.1, 1.2, 0], [-0.9, 0.7, 0.3], [-1.5, 0.9, 0.1], [-1.7, 1.5, -0.2], [-1.4, 1.9, -0.1]], 0.42, 0.08); add(g, new THREE.ConeGeometry(0.4, 0.6, 3), mat, -1.35, 2.1, -0.1, 0, 0, 0.4, 1, 1, 0.3); return g; }
  function figura(mat, o) {   // o: { sentada, brazoD: [x,y,z] fin, brazoI, corona, alas, desnudo }
    const g = new THREE.Group(), y0 = o.sentada ? 0.5 : 0;
    if (o.sentada) { add(g, new THREE.CylinderGeometry(0.75, 0.95, 1.1, 14), mat, 0.25, 0.55, 0); capsula(g, mat, 0.18, 0.7, 0.75, 0.55, 0.22, 0, 0, Math.PI / 2 * 0.9); capsula(g, mat, 0.18, 0.7, 0.75, 0.55, -0.22, 0, 0, Math.PI / 2 * 0.9); }
    else if (o.desnudo) { capsula(g, mat, 0.16, 1.0, 0, 0.7, 0.15); capsula(g, mat, 0.16, 1.0, 0.05, 0.7, -0.15); add(g, new THREE.CylinderGeometry(0.4, 0.42, 0.5, 12), mat, 0, 1.45, 0); }
    else add(g, new THREE.CylinderGeometry(0.42, 0.72, 1.7, 14), mat, 0, 0.85, 0);   // túnica
    const yT = o.sentada ? 1.1 : 1.7; capsula(g, mat, 0.34, 0.6, 0, y0 + yT + 0.55, 0); esfera(g, mat, 0.26, 0, y0 + yT + 1.35, 0);
    const hombro = (s) => [0, y0 + yT + 0.85, s * 0.42];
    for (const [s, fin] of [[1, o.brazoD || [0.2, -0.6, 0.3]], [-1, o.brazoI || [0.2, -0.6, -0.3]]]) { const h = hombro(s); tubo(g, mat, [h, [h[0] + fin[0] * 0.5, h[1] + fin[1] * 0.5, h[2] + fin[2] * 0.5], [h[0] + fin[0], h[1] + fin[1], h[2] + fin[2]]], 0.1); }
    if (o.corona) { add(g, new THREE.CylinderGeometry(0.24, 0.28, 0.22, 10), o.corona, 0, y0 + yT + 1.62, 0); instancias(g, new THREE.BoxGeometry(0.06, 0.12, 0.06), o.corona, bordeCirc(0, 0, 0.25, 0.1).map(p => [p[0], y0 + yT + 1.79, p[1]])); }
    if (o.alas) for (const s of [-1, 1]) { const ala = new THREE.Shape(); ala.moveTo(0, 0); ala.quadraticCurveTo(0.8, 1.6, 0.2, 2.4); ala.quadraticCurveTo(0.6, 1.2, 1.6, 1.6); ala.quadraticCurveTo(1.0, 0.6, 0, 0);
      add(g, new THREE.ExtrudeGeometry(ala, { depth: 0.06, bevelEnabled: false }), mat, -0.1, y0 + yT + 0.6, s * 0.3, 0, s * 1.2, 0); }
    return g; }

  /* ===== CIBELES: la diosa en su carro tirado por dos leones, sobre una peña, en la gran taza con escalinata ===== */
  function cibeles() { const G = new THREE.Group(), m = MARMOL;
    for (let k = 0; k < 3; k++) add(G, new THREE.CylinderGeometry(13 - k * 0.6, 13.2 - k * 0.6, 0.25, 48), GRANITO, 0, 0.12 + k * 0.25, 0);
    taza(G, m, 11.5, 1.1, 0.7, true); rocas(G, 4.5, 1.5, 16, 4711); add(G, new THREE.CylinderGeometry(4.2, 5.0, 1.4, 20), ROCA, 0, 2.0, 0);
    const yb = 2.7, C = new THREE.Group(); C.position.y = yb; G.add(C);
    // carro: caja curva, ruedas con radios y lanza
    const caja = new THREE.Shape(); caja.moveTo(-1.5, 0); caja.lineTo(1.0, 0); caja.quadraticCurveTo(1.6, 0.8, 1.0, 1.4); caja.lineTo(-1.5, 1.6); caja.lineTo(-1.5, 0);
    add(C, new THREE.ExtrudeGeometry(caja, { depth: 2.0, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 }), m, -1.2, 0.8, -1.0);
    for (const s of [-1, 1]) { const rueda = new THREE.Group(); rueda.add(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1, 8, 32), m)); for (let k = 0; k < 10; k++) { const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 6), m); rr.rotation.z = k / 10 * Math.PI; rueda.add(rr); }
      rueda.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12), m)); rueda.children[rueda.children.length - 1].rotation.x = Math.PI / 2; rueda.position.set(-1.6, 1.15, s * 1.2); C.add(rueda); }
    tubo(C, m, [[0.6, 1.0, 0], [1.8, 1.1, 0], [3.0, 1.4, 0]], 0.08);
    for (const s of [-1, 1]) { const l = leon(m); l.position.set(2.6, 0, s * 0.9); C.add(l); }
    // la diosa sentada, con corona de torres, cetro y llave
    const d = figura(m, { sentada: true, corona: m, brazoD: [0.5, 0.9, 0.35], brazoI: [0.6, -0.3, -0.4] }); d.position.set(-1.1, 1.8, 0); d.rotation.y = 0; C.add(d);
    tubo(C, BRONCE, [[-0.6, 3.6, 0.8], [-0.6, 5.6, 0.85]], 0.04); esfera(C, DORADO, 0.12, -0.6, 5.7, 0.85); tubo(C, BRONCE, [[-0.5, 3.3, -0.8], [-0.2, 3.3, -0.85]], 0.05);
    // amorcillos con ánfora a los lados de la peña y chorros
    for (const s of [-1, 1]) { const a = figura(m, { desnudo: true, brazoD: [0.4, 0.4, 0.2], brazoI: [0.4, 0.4, -0.2] }); a.scale.setScalar(0.6); a.position.set(-3.3, 1.8, s * 2.5); a.rotation.y = s * 0.8; G.add(a); add(G, new THREE.SphereGeometry(0.3, 10, 8), m, -2.9, 3.0, s * 2.3, 0, 0, 0, 1, 1.4, 1); }
    chorros(G, 1.65, 9.5, 10, 2.6, true);
    G.userData = { params: { tipo: 'Fuente de Cibeles', mejora: 'sustituye a la de cajas de la v286', partes: 'escalinata y gran taza torneada, peña, carro con ruedas de radios, dos leones con melena y cola, la diosa sentada con corona de torres, cetro y llave, amorcillos y chorros' } };
    return G; }

  /* ===== NEPTUNO: el dios de pie en su concha, tirada por dos caballos marinos; serpiente, delfines y chorros ===== */
  function neptuno() { const G = new THREE.Group(), m = MARMOL;
    for (let k = 0; k < 2; k++) add(G, new THREE.CylinderGeometry(11 - k * 0.6, 11.2 - k * 0.6, 0.25, 48), GRANITO, 0, 0.12 + k * 0.25, 0);
    taza(G, m, 9.5, 1.0, 0.45, true); rocas(G, 3.4, 1.2, 14, 1786); add(G, new THREE.CylinderGeometry(3.0, 3.8, 1.0, 18), ROCA, 0, 1.6, 0);
    const yb = 2.1;
    // concha: abanico estriado
    const sh = new THREE.Shape(); sh.moveTo(0, 0); for (let k = 0; k <= 12; k++) { const a = Math.PI * (0.15 + 0.7 * k / 12), r = k % 2 ? 1.7 : 1.9; sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } sh.lineTo(0, 0);
    add(G, new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1 }), m, -0.6, yb, 0.8, 0, Math.PI / 2, 0);
    for (const s of [-1, 1]) { const c = caballoMarino(m); c.position.set(1.0, yb - 0.6, s * 0.85); G.add(c); }
    const n = figura(m, { desnudo: true, brazoD: [0.2, 1.1, 0.5], brazoI: [0.3, -0.5, -0.4], corona: DORADO }); n.position.set(-0.6, yb + 0.9, 0); n.scale.setScalar(1.25); G.add(n);
    tubo(G, BRONCE, [[-0.2, yb + 1.2, 1.05], [-0.2, yb + 5.6, 1.1]], 0.05); for (const dz of [-0.18, 0, 0.18]) tubo(G, BRONCE, [[-0.2, yb + 5.4, 1.1 + dz], [-0.2, yb + 6.1, 1.1 + dz]], 0.035);   // tridente
    tubo(G, L(0x5d6b4c), [[0.1, yb + 3.0, -0.7], [0.4, yb + 2.4, -0.9], [0.2, yb + 1.8, -1.1], [0.5, yb + 1.4, -1.0]], 0.08);   // serpiente
    for (const [x, z, ry] of [[3.5, 3.2, 0.7], [3.5, -3.2, -0.7], [-4.0, 2.4, 2.4], [-4.0, -2.4, -2.4]]) { const dg = new THREE.Group(); tubo(dg, m, [[0, 0.3, 0], [0.6, 0.7, 0], [1.2, 0.5, 0], [1.5, 1.0, 0]], 0.3, 0.06); dg.position.set(x, 1.3, z); dg.rotation.y = ry; G.add(dg);
      tubo(G, CHORRO, [[x, 1.8, z], [x * 1.1, 3.4, z * 1.1], [x * 1.3, 1.5, z * 1.3]], 0.05); }
    G.userData = { params: { tipo: 'Fuente de Neptuno', mejora: 'sustituye a la de cajas de la v286', partes: 'gran taza torneada, peña, concha estriada, dos caballos marinos con cola de pez, Neptuno con corona y tridente, serpiente, delfines y chorros' } };
    return G; }

  /* ===== APOLO (de las Cuatro Estaciones), paseo del Prado: pedestal con las cuatro estaciones sentadas y Apolo con la lira arriba ===== */
  function apolo() { const G = new THREE.Group(), m = MARMOL, mp = marmol();
    add(G, new THREE.CylinderGeometry(7.5, 7.7, 0.25, 40), GRANITO, 0, 0.12, 0); taza(G, m, 6.5, 0.9, 0.25, true);
    bloque(G, mp, 3.6, 2.8, 3.6, 0, 0.6, 0); bloque(G, mp, 4.2, 0.4, 4.2, 0, 3.4, 0); bloque(G, mp, 2.0, 3.0, 2.0, 0, 3.8, 0); bloque(G, mp, 2.6, 0.4, 2.6, 0, 6.8, 0);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4, e = figura(m, { sentada: true, brazoD: [0.5, 0.2, 0.3], brazoI: [0.2, 0.6, -0.3] }); e.scale.setScalar(0.8); e.position.set(Math.cos(a) * 2.4, 3.0, Math.sin(a) * 2.4); e.rotation.y = -a; G.add(e); }
    const ap = figura(m, { desnudo: true, brazoD: [0.3, 0.5, 0.4], brazoI: [0.4, -0.2, -0.3] }); ap.position.set(0, 7.2, 0); ap.scale.setScalar(1.15); G.add(ap);
    const lira = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 14, Math.PI), DORADO); lira.position.set(0.5, 9.6, 0.55); lira.rotation.x = Math.PI; G.add(lira);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; add(G, new THREE.SphereGeometry(0.7, 12, 8, 0, Math.PI), m, Math.cos(a) * 2.2, 1.4, Math.sin(a) * 2.2, 0, -a + Math.PI / 2, 0, 1, 1, 0.5); tubo(G, CHORRO, [[Math.cos(a) * 2.3, 1.6, Math.sin(a) * 2.3], [Math.cos(a) * 3.0, 1.7, Math.sin(a) * 3.0], [Math.cos(a) * 3.4, 1.0, Math.sin(a) * 3.4]], 0.04); }
    G.userData = { params: { tipo: 'Fuente de Apolo (de las Cuatro Estaciones)', lugar: 'paseo del Prado', partes: 'taza torneada, pedestal con las cuatro estaciones sentadas, Apolo con la lira en lo alto, conchas con chorros' } };
    return G; }

  /* ===== ÁNGEL CAÍDO (Retiro): dos tazas de granito, pedestal octogonal con diablillos y mascarones, Lucifer de bronce cayendo con una serpiente ===== */
  function angelCaido() { const G = new THREE.Group(), gr = GRANITO, br = BRONCE;
    add(G, new THREE.CylinderGeometry(7, 7.2, 0.8, 8), gr, 0, 0.4, 0); add(G, new THREE.CylinderGeometry(6.4, 6.4, 0.05, 8), AGUA, 0, 0.83, 0);
    add(G, new THREE.CylinderGeometry(3.0, 2.4, 1.0, 8), gr, 0, 1.3, 0); add(G, new THREE.CylinderGeometry(2.7, 2.7, 0.05, 8), AGUA, 0, 1.83, 0);
    add(G, new THREE.CylinderGeometry(1.25, 1.45, 5.2, 8), gr, 0, 4.4, 0); add(G, new THREE.CylinderGeometry(1.6, 1.4, 0.5, 8), gr, 0, 7.25, 0); add(G, new THREE.CylinderGeometry(1.2, 1.6, 0.4, 8), gr, 0, 7.7, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, x = Math.cos(a) * 1.4, z = Math.sin(a) * 1.4; esfera(G, br, 0.28, x, 3.0, z); if (k % 2 === 0) { const dv = figura(br, { desnudo: true, brazoD: [0.3, 0.4, 0.2], brazoI: [0.3, 0.4, -0.2] }); dv.scale.setScalar(0.45); dv.position.set(x * 1.05, 4.6, z * 1.05); dv.rotation.y = -a; G.add(dv); }
      tubo(G, CHORRO, [[x * 1.2, 3.0, z * 1.2], [x * 1.6, 3.1, z * 1.6], [x * 1.9, 1.8, z * 1.9]], 0.035); }
    const lu = figura(br, { desnudo: true, alas: true, brazoD: [0.2, 1.0, 0.5], brazoI: [0.3, 0.6, -0.5] }); lu.position.set(0, 7.9, 0); lu.rotation.z = -0.5; lu.scale.setScalar(1.2); G.add(lu);
    tubo(G, L(0x3f4a38), [[0.3, 8.1, 0.2], [0.8, 8.8, 0.5], [0.5, 9.6, 0.1], [1.0, 10.0, -0.3]], 0.09);
    G.userData = { params: { tipo: 'Fuente del Ángel Caído (Retiro)', partes: 'dos tazas octogonales de granito, pedestal con diablillos y mascarones de bronce que echan agua, Lucifer de bronce cayendo con alas y serpiente' } };
    return G; }

  /* ===== ALCACHOFA (Retiro): pilón ochavado, tritón y nereida sujetando el escudo de Madrid, columna rematada en alcachofa ===== */
  function alcachofa() { const G = new THREE.Group(), m = MARMOL, mp = marmol();
    add(G, new THREE.CylinderGeometry(6, 6.2, 0.8, 8), GRANITO, 0, 0.4, 0); add(G, new THREE.CylinderGeometry(5.6, 5.6, 0.05, 8), AGUA, 0, 0.83, 0);
    bloque(G, mp, 3.0, 2.2, 2.0, 0, 0.6, 0); add(G, new THREE.CylinderGeometry(0.6, 0.7, 2.6, 12), m, 0, 4.1, 0);
    for (const s of [-1, 1]) { const f = figura(m, { desnudo: true, brazoD: [0.0, 0.9, -s * 0.3], brazoI: [0.3, -0.4, s * 0.3] }); f.position.set(s * 1.5, 2.8, 0); f.rotation.y = s * Math.PI / 2; G.add(f);
      tubo(G, m, [[s * 1.6, 3.2, 0], [s * 2.4, 2.9, 0.4], [s * 2.8, 3.3, 0.8]], 0.25, 0.06); }
    const esc = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.6, 0.15, 16), L(0xd8cfbd)); esc.rotation.x = Math.PI / 2; esc.position.set(0, 4.0, 0.8); G.add(esc);
    for (let k = 0; k < 6; k++) add(G, new THREE.ConeGeometry(0.75 - k * 0.11, 0.45, 12), L(0x9ea383), 0, 5.6 + k * 0.28, 0, k % 2 ? 0 : Math.PI);   // la alcachofa
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; tubo(G, CHORRO, [[Math.cos(a) * 0.7, 5.6, Math.sin(a) * 0.7], [Math.cos(a) * 1.6, 5.9, Math.sin(a) * 1.6], [Math.cos(a) * 2.6, 2.0, Math.sin(a) * 2.6], [Math.cos(a) * 2.8, 0.8, Math.sin(a) * 2.8]], 0.03); }
    G.userData = { params: { tipo: 'Fuente de la Alcachofa (Retiro)', partes: 'pilón ochavado, tritón y nereida con el escudo de Madrid, columna rematada en alcachofa con chorros' } };
    return G; }

  /* ===== PALACIO DE CRISTAL (Retiro): planta de cruz, zócalo de ladrillo con azulejos, bóveda y cúpula de vidrio sobre nervios de hierro, pórtico jónico y estanque con escalinata ===== */
  function palacioCristal() { const G = new THREE.Group(), VID = new THREE.MeshLambertMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }), HI = L(0x3e4a4e), LAD = matPiedra('ladrilloRojo', 0xffffff);
    const nave = (lg, an, h, x, z, ry) => { const g = new THREE.Group(); bloque(g, LAD, lg, 1.4, an, 0, 0, 0); add(g, new THREE.BoxGeometry(lg, 0.2, 0.06), L(0x2f6fa8), 0, 1.1, an / 2 + 0.04); add(g, new THREE.BoxGeometry(lg, 0.2, 0.06), L(0x2f6fa8), 0, 1.1, -an / 2 - 0.04);
      for (const s of [1, -1]) add(g, new THREE.PlaneGeometry(lg, h - 1.4), VID, 0, 1.4 + (h - 1.4) / 2, s * an / 2, 0, s > 0 ? 0 : Math.PI, 0);
      add(g, new THREE.CylinderGeometry(an / 2, an / 2, lg, 24, 1, true, 0, Math.PI), VID, 0, h, 0, 0, 0, Math.PI / 2);   // bóveda de cañón
      const nerv = []; for (let x = -lg / 2; x <= lg / 2 + 0.01; x += 1.6) { for (const s of [1, -1]) nerv.push([x, 1.4 + (h - 1.4) / 2, s * an / 2, 0, 1, h - 1.4, 1]); } instancias(g, new THREE.BoxGeometry(0.1, 1, 0.1), HI, nerv);
      for (let x = -lg / 2; x <= lg / 2 + 0.01; x += 1.6) { const arco = new THREE.Mesh(new THREE.TorusGeometry(an / 2, 0.06, 4, 20, Math.PI), HI); arco.position.set(x, h, 0); arco.rotation.y = Math.PI / 2; g.add(arco); }
      g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); };
    nave(54, 18, 10, 0, 0, 0); nave(28, 14, 9, 0, 0, Math.PI / 2);
    // cúpula central sobre tambor de vidrio, y linterna
    add(G, new THREE.CylinderGeometry(8, 8, 6, 24, 1, true), VID, 0, 13, 0); instancias(G, new THREE.BoxGeometry(0.12, 6, 0.12), HI, bordeCirc(0, 0, 8, 1.6).map(p => [p[0], 13, p[1]]));
    add(G, new THREE.SphereGeometry(8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), VID, 0, 16, 0); for (let k = 0; k < 16; k++) { const a = new THREE.Mesh(new THREE.TorusGeometry(8, 0.07, 4, 20, Math.PI / 2), HI); a.position.set(0, 16, 0); a.rotation.set(0, k / 16 * Math.PI * 2, Math.PI / 2); a.rotation.order = 'YXZ'; G.add(a); }
    add(G, new THREE.CylinderGeometry(1.5, 1.5, 2.5, 12), VID, 0, 25.2, 0); add(G, new THREE.ConeGeometry(1.8, 1.6, 12), HI, 0, 27.3, 0);
    // pórtico jónico hacia el estanque (sur, z+)
    const P = new THREE.Group(); for (let k = -2; k <= 2; k++) { add(P, new THREE.CylinderGeometry(0.35, 0.4, 7, 14), MARMOL, k * 2.4, 4.9, 0); add(P, new THREE.BoxGeometry(1.0, 0.3, 1.0), MARMOL, k * 2.4, 8.5, 0); }
    bloque(P, LAD, 12, 1.4, 4, 0, 0, -1); add(P, new THREE.BoxGeometry(12.5, 1.0, 1.5), MARMOL, 0, 9.1, 0); const fr = new THREE.Shape(); fr.moveTo(-6.3, 0); fr.lineTo(0, 2.2); fr.lineTo(6.3, 0); fr.lineTo(-6.3, 0);
    add(P, new THREE.ExtrudeGeometry(fr, { depth: 1.2, bevelEnabled: false }), MARMOL, 0, 9.6, -0.6); P.position.set(0, 0, 9 + 2.5); G.add(P);
    // estanque con escalinata que baja al agua y ahuehuetes
    add(G, new THREE.BoxGeometry(46, 0.1, 22), L(0x4f8fa8), 0, -0.35, 36); for (const [w, d, x, z] of [[48, 1, 0, 24.5], [48, 1, 0, 47.5], [1, 24, -23.5, 36], [1, 24, 23.5, 36]]) add(G, new THREE.BoxGeometry(w, 1.0, d), GRANITO, x, -0.2, z);
    for (let k = 0; k < 5; k++) add(G, new THREE.BoxGeometry(14, 0.25, 1.2), GRANITO, 0, -0.1 - k * 0.15, 20 + k * 1.1);
    for (const [x, z] of [[-14, 33], [-9, 40], [12, 42]]) { add(G, new THREE.CylinderGeometry(0.6, 1.1, 8, 10), L(0x6b4d36), x, 3.5, z); add(G, new THREE.ConeGeometry(4, 12, 12), L(0x5f7a3a), x, 12, z); }
    add(G, new THREE.BoxGeometry(110, 0.06, 90), L(0x7b8f5a), 0, -0.7, 15);
    G.userData = { params: { tipo: 'Palacio de Cristal (Retiro)', mejora: 'sustituye al de la v399 (contorno levantado)', partes: 'planta de cruz con zócalo de ladrillo y azulejo, bóvedas y cúpula de vidrio sobre nervios de hierro, linterna, pórtico jónico con frontón, estanque con escalinata y ahuehuetes' } };
    return G; }

  const nuevos = { cibeles: ['Fuente de Cibeles (mejorada)', cibeles], neptuno: ['Fuente de Neptuno (mejorada)', neptuno], apolo: ['Fuente de Apolo', apolo], angelCaido: ['Fuente del Ángel Caído (mejorada)', angelCaido], alcachofa: ['Fuente de la Alcachofa', alcachofa], palacioCristal: ['Palacio de Cristal (mejorado)', palacioCristal] };
  Object.assign(M2.util, { figura, leon, caballoMarino });
  Object.assign(M2.MONU, nuevos); const cat = EG.CATEGORIAS.find(c => c.id === 'monumentos');
  for (const [k, v] of Object.entries(nuevos)) { cat.zonas.push([k, v[0]]); cat.unica.push(k); }
})(window.EdificiosGen);
/* Lote de Madrid pedido por Carlos (2-dic, 12:18): monumento a Alfonso XII en el Retiro, estatua de Velázquez en el Prado, estaciones de Atocha y Príncipe Pío,
   y puentes del Manzanares (Segovia, Toledo, del Rey, de los Franceses, pasarela en espiral de Arganzuela, puentes cáscara del Matadero). Medidas de OSM. */
(function (EG) {
  'use strict';
  const M2 = EG.monumentos, U = EG.util, { bloque, cilindro, instancias, pieza, matPiedra, bordeCirc } = M2.util, L = c => new THREE.MeshLambertMaterial({ color: c });
  const MARMOL = L(0xefebe2), BRONCE = L(0x4f5a46), GRANITO = () => matPiedra('sillarGranito', 0xf1efea), AGUA = L(0x4f8fa8), HIERRO = L(0x3e4a4e);
  const VIDRIO = new THREE.MeshLambertMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const add = (G, geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const figura = (...a) => M2.util.figura(...a), leon = (...a) => M2.util.leon(...a);

  /* ===== MONUMENTO A ALFONSO XII (Retiro): columnata semicircular doble, pilar central con la estatua ecuestre, leones y escalinata al estanque ===== */
  function alfonsoXII() { const G = new THREE.Group(), m = MARMOL, gr = GRANITO(), R = 34;
    // columnata en semicírculo hacia el estanque (x+ es el agua)
    const col = []; for (let k = 0; k <= 28; k++) { const a = Math.PI / 2 + k / 28 * Math.PI; for (const rr of [R, R - 3.2]) col.push([Math.cos(a) * rr, 5.5, Math.sin(a) * rr]); }
    instancias(G, new THREE.CylinderGeometry(0.55, 0.62, 9, 12), m, col);
    const ar = new THREE.Mesh(new THREE.TorusGeometry(R - 1.6, 1.8, 4, 40, Math.PI), m); ar.rotation.set(Math.PI / 2, 0, Math.PI / 2); ar.position.y = 10.8; ar.scale.z = 0.35; G.add(ar);
    add(G, new THREE.CylinderGeometry(R + 1, R + 1, 1.0, 40, 1, false, Math.PI, Math.PI), gr, 0, 0.5, 0);
    for (const s of [-1, 1]) { bloque(G, gr, 6, 13, 6, 0, 0, s * R); const g2 = figura(m, { sentada: true, brazoD: [0.4, 0.6, 0.3], brazoI: [0.3, -0.4, -0.3] }); g2.position.set(0, 13, s * R); G.add(g2); }
    // pilar central y estatua ecuestre de bronce
    bloque(G, gr, 12, 4, 16, 6, 0, 0); bloque(G, m, 8, 14, 8, 6, 4, 0); bloque(G, m, 9, 1.2, 9, 6, 18, 0);
    const cab = new THREE.Group(); add(cab, new THREE.CapsuleGeometry(0.9, 2.6, 4, 10), BRONCE, 0, 2.6, 0, 0, 0, Math.PI / 2); add(cab, new THREE.CapsuleGeometry(0.45, 1.3, 4, 8), BRONCE, 1.9, 3.6, 0, 0, 0, -0.6);
    add(cab, new THREE.SphereGeometry(0.4, 10, 8), BRONCE, 2.5, 4.3, 0); for (const [x, z] of [[1.2, 0.45], [1.2, -0.45], [-1.2, 0.45], [-1.2, -0.45]]) add(cab, new THREE.CapsuleGeometry(0.17, 1.4, 4, 8), BRONCE, x, 1.0, z);
    const jin = figura(BRONCE, { desnudo: false, brazoD: [0.5, 0.3, 0.3], brazoI: [0.4, -0.2, -0.3] }); jin.scale.setScalar(0.9); jin.position.set(-0.2, 3.0, 0); cab.add(jin); cab.position.set(6, 19.2, 0); cab.scale.setScalar(1.3); G.add(cab);
    // grupos escultóricos al pie del pilar y leones en la escalinata
    for (const s of [-1, 1]) { const f = figura(m, { sentada: true, brazoD: [0.5, 0.4, 0.3], brazoI: [0.4, 0.1, -0.3] }); f.position.set(11, 4, s * 5); f.rotation.y = -Math.PI / 2; G.add(f); }
    for (let k = 0; k < 7; k++) bloque(G, gr, 2.2, 0.35, 34 - k * 2, 12 + k * 2.2, 0, 0);
    for (const s of [-1, 1]) { const l = leon(m); l.position.set(26, 0.8, s * 12); l.rotation.y = Math.PI; l.scale.setScalar(1.2); G.add(l); bloque(G, gr, 4, 0.8, 3, 26, 0, s * 12); }
    add(G, new THREE.BoxGeometry(40, 0.1, 90), AGUA, 47, -0.2, 0); add(G, new THREE.BoxGeometry(120, 0.06, 100), L(0xcfc6b2), 10, -0.3, 0);
    G.userData = { params: { tipo: 'Monumento a Alfonso XII (Retiro)', lugar: '40,4173 · −3,6831 (OSM)', mejora: 'sustituye al de la v399', partes: 'doble columnata en semicírculo con figuras sobre los extremos, pilar con la estatua ecuestre de bronce, grupos al pie, escalinata al estanque con leones' } };
    return G; }

  /* ===== ESTACIÓN DE ATOCHA (histórica): marquesina de hierro y vidrio, fachadas de ladrillo con la gran vidriera en arco, torrecillas con bolas; jardín tropical dentro ===== */
  function atocha() { const G = new THREE.Group(), lad = matPiedra('ladrilloRojo', 0xffffff), Lg = 152, A = 48, H = 27;
    const arco = (lg, x, z) => { add(G, new THREE.CylinderGeometry(A / 2, A / 2, lg, 32, 1, true, 0, Math.PI), VIDRIO, x, H - A / 2 + 4, z, 0, 0, Math.PI / 2); for (let i = 0; i <= lg / 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(A / 2, 0.25, 4, 24, Math.PI), HIERRO); t.position.set(-lg / 2 + i * 4, H - A / 2 + 4, z); t.rotation.y = Math.PI / 2; G.add(t); } };
    for (const s of [-1, 1]) { bloque(G, lad, Lg, H - A / 2 + 4, 2.4, 0, 0, s * A / 2); }
    arco(Lg, 0, 0);
    // fachadas de la glorieta y de atrás: ladrillo con gran vidriera en arco y dos torrecillas con bolas
    for (const s of [-1, 1]) { const x = s * (Lg / 2 + 1.5); const sh = new THREE.Shape(); sh.moveTo(-A / 2 - 4, 0); sh.lineTo(-A / 2 - 4, H - A / 2 + 6); sh.absarc(0, H - A / 2 + 6, A / 2 + 4, Math.PI, 0, true); sh.lineTo(A / 2 + 4, 0); sh.lineTo(-A / 2 - 4, 0);
      const hu = new THREE.Path(); hu.moveTo(-A / 2 + 4, 6); hu.lineTo(-A / 2 + 4, H - A / 2 + 6); hu.absarc(0, H - A / 2 + 6, A / 2 - 4, Math.PI, 0, true); hu.lineTo(A / 2 - 4, 6); hu.lineTo(-A / 2 + 4, 6); sh.holes.push(hu);
      const f = add(G, new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false, curveSegments: 24 }), L(0xb9654a), x, 0, 0, 0, Math.PI / 2, 0); f.position.x -= s > 0 ? 0 : 3;
      add(G, new THREE.PlaneGeometry(A - 8, H - 2), VIDRIO, x, (H - 2) / 2 + 6, 0, 0, Math.PI / 2, 0);
      for (const z of [-A / 2 - 3, A / 2 + 3]) { bloque(G, lad, 6, H + 6, 6, x, 0, z); cilindro(G, lad, 2.4, 2.4, 3, x, H + 6, z, 12); add(G, new THREE.SphereGeometry(2.2, 14, 10), L(0x8a8f88), x, H + 11, z); } }
    // jardín tropical: palmeras bajo la marquesina
    for (let k = 0; k < 16; k++) { const x = -Lg / 2 + 10 + (k % 8) * 18, z = (k < 8 ? -1 : 1) * 9; add(G, new THREE.CylinderGeometry(0.4, 0.5, 9, 8), L(0x7a6a52), x, 4.5, z); for (let h = 0; h < 6; h++) add(G, new THREE.ConeGeometry(0.5, 4, 4), L(0x3f7a3a), x + Math.cos(h) * 1.6, 9.5, z + Math.sin(h) * 1.6, Math.cos(h) * 1.2, 0, Math.sin(h) * 1.2); }
    add(G, new THREE.BoxGeometry(Lg - 10, 0.1, A - 6), L(0x5f7a3e), 0, 0.05, 0); add(G, new THREE.BoxGeometry(Lg + 60, 0.06, A + 60), L(0xcfc6b2), 0, -0.04, 0);
    G.userData = { params: { tipo: 'Estación de Atocha (edificio histórico)', lugar: '40,4070 · −3,6912 (OSM)', partes: 'marquesina de hierro y vidrio de ~152 × 48 m, fachadas de ladrillo con la gran vidriera en arco, torrecillas con bolas, jardín tropical dentro' } };
    return G; }

  /* ===== ESTACIÓN DE PRÍNCIPE PÍO (del Norte): marquesina de hierro y vidrio tras el edificio de viajeros, con pabellones y reloj ===== */
  function principePio() { const G = new THREE.Group(), pie = matPiedra('sillarBlanco', 0xfffaf0), lad = matPiedra('ladrilloVisto', 0xffffff), Lg = 150, A = 40, H = 22;
    for (const s of [-1, 1]) bloque(G, lad, Lg, 10, 2, 0, 0, s * A / 2);
    add(G, new THREE.CylinderGeometry(A / 2, A / 2, Lg, 32, 1, true, 0, Math.PI), VIDRIO, 0, 10, 0, 0, 0, Math.PI / 2); for (let i = 0; i <= Lg / 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(A / 2, 0.22, 4, 24, Math.PI), HIERRO); t.position.set(-Lg / 2 + i * 5, 10, 0); t.rotation.y = Math.PI / 2; G.add(t); }
    // edificio de viajeros a lo largo (z+), con pabellones de esquina con mansarda y reloj en el centro
    bloque(G, pie, Lg + 10, 14, 14, 0, 0, A / 2 + 7); M2.util.tejadoPiz && 0; const t = U.tejado({ w: Lg + 10, d: 14, h: 3, forma: 'cuatro', vuelo: 0.4, tipo: 'pizarra', semilla: 2 }); t.position.set(0, 14, A / 2 + 7); G.add(t);
    for (const x of [-Lg / 2 - 2, 0, Lg / 2 + 2]) { bloque(G, pie, 18, 19, 16, x, 0, A / 2 + 7); const tt = U.tejado({ w: 18, d: 16, h: 6, forma: 'cuatro', vuelo: 0.3, tipo: 'pizarra', semilla: 2 }); tt.position.set(x, 19, A / 2 + 7); G.add(tt); }
    const rel = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), L(0xf5f1e6)); rel.position.set(0, 16, A / 2 + 15.06); G.add(rel);
    for (let k = 0; k < 24; k++) for (const y of [3, 8.5]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.4), L(0x2f3a44)); v.position.set(-Lg / 2 + 3 + k * (Lg - 6) / 23, y, A / 2 + 14.06); G.add(v); }
    add(G, new THREE.BoxGeometry(Lg + 60, 0.06, A + 70), L(0xcfc6b2), 0, -0.04, 10);
    G.userData = { params: { tipo: 'Estación de Príncipe Pío (del Norte)', lugar: '40,4213 · −3,7191 (OSM)', partes: 'marquesina de hierro y vidrio de ~150 × 40 m, edificio de viajeros con pabellones de mansarda y reloj' } };
    return G; }

  /* ===== PUENTES DEL MANZANARES ===== */
  function puenteArcos(o) {   // o: { largo, ancho, arcos, alto, mat, tajamar, remates, templetes, rio }
    const G = new THREE.Group(), m = o.mat, n = o.arcos, paso = o.largo / n, pila = paso * 0.28, luz = paso - pila, r = luz / 2, hA = o.alto - 2.0;
    const sh = new THREE.Shape(); sh.moveTo(-o.largo / 2, 0); sh.lineTo(-o.largo / 2, o.alto); sh.lineTo(o.largo / 2, o.alto); sh.lineTo(o.largo / 2, 0);
    for (let i = n - 1; i >= 0; i--) { const cx = -o.largo / 2 + paso * (i + 0.5); sh.lineTo(cx + r, 0); sh.lineTo(cx + r, hA - r); sh.absarc(cx, hA - r, r, 0, Math.PI, false); sh.lineTo(cx - r, 0); } sh.lineTo(-o.largo / 2, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: o.ancho, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -o.ancho / 2); pieza(G, g, m, 0, 0, 0);
    for (const s of [-1, 1]) bloque(G, m, o.largo, 1.1, 0.5, 0, o.alto, s * (o.ancho / 2 - 0.25));   // pretiles
    for (let i = 1; i < n; i++) { const x = -o.largo / 2 + paso * i; for (const s of [-1, 1]) { const tj = add(G, new THREE.CylinderGeometry(pila / 2, pila / 2, hA - r * 0.6, 14, 1, false, 0, Math.PI), m, x, (hA - r * 0.6) / 2, s * o.ancho / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
        if (o.remates === 'bolas') { add(G, new THREE.SphereGeometry(0.5, 10, 8), m, x, o.alto + 1.6, s * (o.ancho / 2 - 0.25)); bloque(G, m, 0.9, 0.5, 0.9, x, o.alto + 1.1, s * (o.ancho / 2 - 0.25)); }
        if (o.remates === 'piramides') { bloque(G, m, 1.2, 0.8, 1.2, x, o.alto + 1.1, s * (o.ancho / 2 - 0.25)); add(G, new THREE.ConeGeometry(0.6, 2.0, 4), m, x, o.alto + 2.9, s * (o.ancho / 2 - 0.25), 0, Math.PI / 4, 0); } } }
    if (o.templetes) for (const s of [-1, 1]) { const T = new THREE.Group(); bloque(T, m, 4, 6, 2, 0, 0, 0); add(T, new THREE.CylinderGeometry(1.3, 1.3, 0.3, 14, 1, false, 0, Math.PI), m, 0, 6.15, 0, 0, Math.PI / 2, Math.PI / 2); add(T, new THREE.ConeGeometry(0.4, 2.4, 6), m, 0, 7.9, 0);
      const f = figura(MARMOL, { brazoD: [0.3, 0.5, 0.3] }); f.scale.setScalar(0.75); f.position.set(0, 1.2, s * 0.6); T.add(f); T.position.set(0, o.alto + 0.6, s * (o.ancho / 2 + 0.5)); G.add(T); }
    if (o.rio !== false) { add(G, new THREE.BoxGeometry(o.largo * 1.6, 0.1, 40), AGUA, 0, 0.2, 0, 0, Math.PI / 2 * 0, 0); G.children[G.children.length - 1].scale.set(0.35, 1, 3.5); G.children[G.children.length - 1].rotation.y = 0; }
    add(G, new THREE.BoxGeometry(o.largo + 40, 0.06, 140), L(0x7b8f5a), 0, -0.05, 0);
    return G; }
  const segovia = () => { const G = puenteArcos({ largo: 150, ancho: 30, arcos: 9, alto: 13, mat: GRANITO(), remates: 'bolas' }); { const asf = L(0x4a4b46), los = L(0xa39f95); bloque(G, asf, 150, 0.14, 21, 0, 13, 0); for (const s of [-1, 1]) bloque(G, los, 150, 0.28, 4, 0, 13, s * 12.4); const ra = L(0xe6e6df); for (const z of [-7, -3.5, 3.5, 7]) for (let x = -73; x < 73; x += 9) bloque(G, ra, 3, 0.17, 0.12, x, 13, z); for (const z of [-0.15, 0.15]) bloque(G, ra, 150, 0.17, 0.1, 0, 13, z); }   /* 29-dic P176: calzada, aceras y rayas */ G.userData = { params: { tipo: 'Puente de Segovia (Juan de Herrera)', lugar: '40,4139 · −3,7229 (OSM, ~150 m)', partes: 'nueve arcos de granito con tajamares, pretiles y bolas' } }; return G; };
  const toledo = () => { const G = puenteArcos({ largo: 150, ancho: 16, arcos: 9, alto: 12, mat: GRANITO(), remates: 'piramides', templetes: true }); for (const q of [1, -1]) { const r = new THREE.Shape(); r.moveTo(0, 0); r.lineTo(q * 24, -4); r.lineTo(0, -6); r.lineTo(0, 0); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(r, { depth: 16, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: 0xb3a994, side: THREE.DoubleSide })); m.position.set(q * 75, 12, -8); m.receiveShadow = true; G.add(m); } /* 29-dic P176: rampas de acceso */ G.userData = { params: { tipo: 'Puente de Toledo (Pedro de Ribera, barroco)', lugar: '40,3996 · −3,7149 (OSM)', partes: 'nueve arcos de granito con tajamares rematados en pirámides, templetes con San Isidro y Santa María de la Cabeza en el centro' } }; return G; };
  const delRey = () => { const G = puenteArcos({ largo: 48, ancho: 12, arcos: 3, alto: 7, mat: GRANITO(), remates: 'bolas' }); G.userData = { params: { tipo: 'Puente del Rey (1816, hoy peatonal)', lugar: '40,4188 · −3,7220 (OSM, ~136 m con rampas)', partes: 'tres arcos de granito con tajamares y pretiles' } }; return G; };
  const franceses = () => { const G = puenteArcos({ largo: 120, ancho: 10, arcos: 5, alto: 14, mat: matPiedra('ladrilloRojo', 0xffffff) }); G.userData = { params: { tipo: 'Puente de los Franceses (ferrocarril, 1862)', lugar: '40,4336 · −3,7350 (OSM)', partes: 'cinco arcos de ladrillo con tajamares; por encima pasa el tren' } }; return G; };
  function espiral() {   // pasarela de Arganzuela: dos conos de cintas de acero en espiral
    const G = new THREE.Group(), acero = L(0xb9bec2);
    for (const [x0, lg, r0] of [[-60, 150, 7], [70, 128, 6]]) { for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120, x = x0 + (t - 0.5) * lg, rr = r0 * (0.35 + 0.65 * Math.sin(Math.PI * t)), a = t * Math.PI * 14 + k * Math.PI; pts.push(new THREE.Vector3(x, 6 + rr + Math.sin(a) * rr, Math.cos(a) * rr)); }
        G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, 0.35, 6, false), acero)); }
      add(G, new THREE.BoxGeometry(lg, 0.4, 4), L(0x8a8f8f), x0, 6, 0); }
    add(G, new THREE.BoxGeometry(60, 0.1, 30), AGUA, 0, 0.2, 0); add(G, new THREE.BoxGeometry(300, 0.06, 140), L(0x7b8f5a), 0, -0.05, 0);
    G.userData = { params: { tipo: 'Pasarela de Arganzuela (Dominique Perrault)', lugar: 'Madrid Río, 40,3975 · −3,7119 (OSM)', partes: 'dos conos de cintas de acero en espiral sobre el río' } }; return G; }
  function cascara() {   // puentes del Matadero y del Invernadero: bóveda rebajada de hormigón con mosaico en el techo
    const G = new THREE.Group(), hor = L(0xd9d6cc), Lg = 46, A = 9;
    const sh = new THREE.Shape(); sh.moveTo(-Lg / 2, 0); sh.quadraticCurveTo(0, 6, Lg / 2, 0); sh.lineTo(Lg / 2, -0.6); sh.quadraticCurveTo(0, 5.4, -Lg / 2, -0.6); sh.lineTo(-Lg / 2, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: A, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0.6, -A / 2); add(G, g, hor, 0, 0, 0);
    const bov = new THREE.Shape(); bov.moveTo(-Lg / 2, 0.6); bov.quadraticCurveTo(0, 9, Lg / 2, 0.6); bov.lineTo(Lg / 2, 0.2); bov.quadraticCurveTo(0, 8.5, -Lg / 2, 0.2); bov.lineTo(-Lg / 2, 0.6);
    const gb = new THREE.ExtrudeGeometry(bov, { depth: A - 1, bevelEnabled: false, curveSegments: 24 }); gb.translate(0, 0, -(A - 1) / 2); add(G, gb, L(0xe8e4da), 0, 0, 0);
    add(G, new THREE.BoxGeometry(14, 0.1, 30), AGUA, 0, 0.2, 0); add(G, new THREE.BoxGeometry(90, 0.06, 60), L(0x7b8f5a), 0, -0.05, 0);
    G.userData = { params: { tipo: 'Puentes cáscara del Matadero y del Invernadero (Madrid Río)', lugar: '40,3911 · −3,7001 y 40,3932 · −3,7020 (OSM)', partes: 'bóveda rebajada de hormigón sobre el tablero, con mosaico en el techo' } }; return G; }

  /* estatua de Velázquez sentado delante de la puerta del Prado */
  const pradoBase = M2.MONU.prado[1];
  M2.MONU.prado[1] = () => { const G = pradoBase(), gr = GRANITO(); bloque(G, gr, 4, 3.4, 4, 0, 0, 20 + 22); bloque(G, gr, 4.6, 0.5, 4.6, 0, 3.4, 42); const v = figura(BRONCE, { sentada: true, brazoD: [0.5, 0.3, 0.3], brazoI: [0.4, 0.0, -0.4] }); v.scale.setScalar(1.3); v.position.set(0, 3.9, 42); v.rotation.y = Math.PI / 2; G.add(v);
    G.userData.params.estatua = 'Velázquez sentado, en bronce, sobre pedestal de granito, delante de la puerta de Velázquez'; return G; };

  const nuevos = { alfonsoXII: ['Monumento a Alfonso XII (mejorado)', alfonsoXII], atocha: ['Estación de Atocha', atocha], principePio: ['Estación de Príncipe Pío', principePio], pSegovia: ['Puente de Segovia', segovia], pToledo: ['Puente de Toledo', toledo], pRey: ['Puente del Rey', delRey], pFranceses: ['Puente de los Franceses', franceses], pArganzuela: ['Pasarela en espiral de Arganzuela', espiral], pCascara: ['Puentes cáscara (Matadero)', cascara] };
  Object.assign(M2.MONU, nuevos); const cat = EG.CATEGORIAS.find(c => c.id === 'monumentos');
  for (const [k, v] of Object.entries(nuevos)) { cat.zonas.push([k, v[0]]); cat.unica.push(k); }
})(window.EdificiosGen);
/* Plantas reales (OSM, edificio «stadium»): radio exterior y del hueco del graderío cada 5°, desde el centro; ángulo 0 = este, en sentido de x→z (z = sur). campo: [x, z, ángulo del lado largo] */
window.PLANTAS_ESTADIOS = {"metropolitano": {"ext": [128.8, 130.1, 131.8, 134.6, 136.8, 139.0, 141.1, 142.8, 143.3, 144.3, 145.3, 145.9, 146.2, 145.4, 143.6, 142.6, 141.8, 141.7, 141.8, 141.7, 141.5, 140.0, 138.5, 137.2, 135.2, 133.5, 131.6, 129.5, 127.4, 125.4, 124.2, 123.0, 121.9, 121.0, 120.9, 121.3, 121.6, 121.9, 123.0, 124.6, 126.5, 129.0, 131.6, 134.0, 135.8, 137.5, 139.2, 140.5, 141.8, 142.8, 143.5, 143.4, 143.5, 144.4, 145.3, 145.1, 146.1, 145.8, 144.8, 144.3, 143.1, 141.8, 140.4, 138.8, 136.8, 134.0, 131.6, 130.0, 128.7, 128.1, 127.5, 127.8], "inn": [56.4, 57.0, 58.1, 59.3, 60.5, 61.9, 63.2, 65.0, 66.8, 68.5, 69.5, 70.3, 71.3, 71.7, 72.2, 71.8, 71.1, 70.1, 68.9, 67.4, 65.8, 64.0, 61.7, 59.7, 57.2, 55.2, 52.5, 50.5, 48.9, 47.6, 46.3, 45.5, 45.1, 44.9, 44.5, 44.5, 44.8, 45.4, 45.9, 46.7, 47.8, 49.5, 51.2, 52.9, 55.2, 57.0, 59.0, 61.3, 63.3, 64.6, 66.4, 67.0, 68.0, 68.6, 68.5, 68.9, 68.2, 67.9, 67.2, 66.3, 65.2, 63.6, 62.1, 60.7, 59.4, 58.3, 57.6, 56.8, 56.1, 55.9, 56.0, 56.2], "campo": [5.4, -0.3, -1.735]}, "bernabeu": {"ext": [125.7, 122.9, 119.3, 111.8, 110.2, 110.7, 112.4, 116.1, 120.8, 126.0, 128.3, 127.2, 122.6, 116.5, 111.6, 107.8, 105.1, 103.2, 102.2, 101.8, 102.2, 103.4, 105.4, 108.3, 112.2, 117.2, 123.3, 129.6, 133.9, 135.6, 134.6, 130.3, 125.3, 121.3, 118.4, 116.5, 115.5, 115.4, 116.2, 117.8, 120.5, 124.1, 128.6, 134.1, 139.5, 142.5, 143.1, 141.0, 136.9, 131.3, 126.7, 123.1, 120.3, 118.5, 117.5, 117.1, 117.7, 119.0, 121.4, 124.7, 129.2, 134.8, 138.9, 135.7, 131.4, 128.3, 126.1, 124.9, 124.7, 125.4, 126.8, 127.5], "inn": [27.2, 27.2, 27.3, 27.6, 28.2, 29.0, 30.1, 31.6, 33.5, 35.8, 38.9, 42.9, 47.5, 49.2, 48.2, 46.7, 45.6, 44.9, 44.6, 44.5, 44.9, 45.6, 46.6, 48.1, 50.1, 52.7, 56.0, 58.1, 58.5, 55.6, 52.1, 49.4, 47.3, 45.6, 44.5, 43.7, 43.2, 43.1, 43.3, 43.9, 44.8, 46.1, 47.9, 50.2, 53.2, 57.0, 61.8, 68.2, 69.9, 67.7, 64.8, 62.6, 61.0, 59.9, 59.3, 59.1, 59.4, 60.2, 61.5, 62.7, 60.9, 53.1, 46.5, 41.6, 37.9, 35.1, 32.9, 31.1, 29.8, 28.8, 28.0, 27.5], "campo": [-7.1, -7.8, -1.497]}};
/* Estadios con su planta real de OSM (Carlos, 2-dic: «Estadio Metropolitano y Santiago Bernabéu ¿está hecho?»).
   Un mismo constructor: graderío escalonado entre el hueco y el borde exterior (radio por ángulo), anillos de palcos, campo orientado como el de verdad,
   fachada con su piel y cubierta. Cada estadio pone su altura por ángulo, sus colores y su piel. */
(function () {
  'use strict';
  const EG = window.EdificiosGen; if (!EG || !EG.monumentos) return;
  const PL = window.PLANTAS_ESTADIOS, MONU = EG.monumentos.MONU;
  const L = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));

  function lienzo(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const radio = (A, th) => { const n = A.length, f = ((th / (2 * Math.PI)) % 1 + 1) % 1 * n, i = Math.floor(f) % n, k = f - Math.floor(f); return A[i] * (1 - k) + A[(i + 1) % n] * k; };

  /* geometría a mano: lista de cuadriláteros con color por vértice y uv */
  function malla() { const P = [], Cc = [], U = []; return { P, Cc, U,
    quad(a, b, c, d, col, uv) { for (const [v, t] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { P.push(v[0], v[1], v[2]); Cc.push(col.r, col.g, col.b); const q = uv ? uv[t] : [0, 0]; U.push(q[0], q[1]); } },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; } }; }

  /* o: { ext, inn, campo, alto(th), asientos:[c1,c2], palco, hueco: margen interior, cubierta(G, ext, alto), piel(G, ext, alto) } */
  function estadio(o) {
    const G = new THREE.Group(), N = 120, PASOS = 26, ext = th => radio(o.ext, th) - 5, inn = th => radio(o.inn, th) + 1.5, y0 = 1.6;
    // altura de la grada en la fracción f (0 = abajo, junto al campo; 1 = arriba): pendiente con dos anillos de palcos
    const yEn = (f, th) => { const H = o.alto(th) - 7; return y0 + f * H * 0.9 + (f > 0.34 ? H * 0.05 : 0) + (f > 0.68 ? H * 0.05 : 0); };
    const M = malla(), c1 = new THREE.Color(o.asientos[0]), c2 = new THREE.Color(o.asientos[1]), cP = new THREE.Color(o.palco), cH = new THREE.Color(0x8d8f91), cS = new THREE.Color(0x6f7174);
    const pt = (th, r, y) => [Math.cos(th) * r, y, Math.sin(th) * r];
    for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI, vom = i % 10 === 0;   // cada 10 sectores, un vomitorio (escalera) más claro
      for (let k = 0; k < PASOS; k++) { const f0 = k / PASOS, f1 = (k + 1) / PASOS, ra0 = inn(a) + (ext(a) - inn(a)) * f0, ra1 = inn(a) + (ext(a) - inn(a)) * f1, rb0 = inn(b) + (ext(b) - inn(b)) * f0, rb1 = inn(b) + (ext(b) - inn(b)) * f1;
        const ya0 = yEn(f0, a), ya1 = yEn(f1, a), yb0 = yEn(f0, b), yb1 = yEn(f1, b), palco = (f0 <= 0.34 && f1 > 0.34) || (f0 <= 0.68 && f1 > 0.68);
        const col = vom ? cH : (o.dibujo ? o.dibujo(a, f0) : (k % 2 ? c1 : c2));
        M.quad(pt(a, ra0, ya0), pt(a, ra0, ya1), pt(b, rb0, yb1), pt(b, rb0, yb0), palco ? cP : cS);   // contrahuella (en los palcos, cristal oscuro)
        M.quad(pt(a, ra0, ya1), pt(a, ra1, ya1), pt(b, rb1, yb1), pt(b, rb0, yb1), col); }               // huella con asientos
      // pretil junto al campo y cerramiento interior del graderío
      M.quad(pt(a, inn(a), 0), pt(a, inn(a), y0), pt(b, inn(b), y0), pt(b, inn(b), 0), cS);
      // corona: de lo alto de la grada al borde exterior
      const ya = yEn(1, a), yb = yEn(1, b); M.quad(pt(a, ext(a), ya), pt(a, ext(a) + 5, ya), pt(b, ext(b) + 5, yb), pt(b, ext(b), yb), cS); }
    const gr = new THREE.Mesh(M.geo(), L(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); gr.castShadow = gr.receiveShadow = true; G.add(gr);
    // el campo: césped a rayas con sus líneas, orientado como el de OSM
    { const tx = lienzo(1050, 680, (g, w, h) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#3f8f3c' : '#4a9a45'; g.fillRect(i * w / 14, 0, w / 14 + 1, h); }
        g.strokeStyle = '#f4f4ee'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w / 2, h - 10); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 91, 0, Math.PI * 2); g.stroke();
        for (const s of [0, 1]) { const x = s ? w - 10 : 10, d = s ? -1 : 1; g.strokeRect(Math.min(x, x + d * 165), h / 2 - 201, 165, 402); g.strokeRect(Math.min(x, x + d * 55), h / 2 - 92, 55, 184); g.beginPath(); g.arc(x + d * 110, h / 2, 91, s ? Math.PI * 0.7 : -Math.PI * 0.3, s ? Math.PI * 1.3 : Math.PI * 0.3); g.stroke(); } });
      const [cx, cz, an] = o.campo, alr = new THREE.Mesh(new THREE.PlaneGeometry(124, 84), L(0x3a7f37)); alr.rotation.x = -Math.PI / 2; alr.rotation.z = -an; alr.position.set(cx, 0.08, cz); alr.receiveShadow = true; G.add(alr);
      const c = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), L(0xffffff, { map: tx })); c.rotation.x = -Math.PI / 2; c.rotation.z = -an; c.position.set(cx, 0.12, cz); c.receiveShadow = true; G.add(c);
      for (const s of [-1, 1]) { const px = cx + Math.cos(an) * s * 52.5, pz = cz + Math.sin(an) * s * 52.5; for (const q of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.44, 6), L(0xffffff)); p.position.set(px - Math.sin(an) * q * 3.66, 1.34, pz + Math.cos(an) * q * 3.66); G.add(p); } } }
    if (o.piel) o.piel(G, th => radio(o.ext, th), o.alto);
    if (o.cubierta) o.cubierta(G, th => radio(o.ext, th), th => radio(o.inn, th), o.alto);
    G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return G; }

  /* una piel vertical alrededor de la planta: perfil(y01) = cuánto sale hacia fuera; tex con u = metros de contorno / ancho del dibujo */
  function anilloVertical(G, R, alto, tex, perfil, anchoDibujo, mat) { const N = 180, F = 8, P = [], U = [], I = []; let s = 0;
    for (let i = 0; i <= N; i++) { const th = i / N * 2 * Math.PI; if (i) { const tp = (i - 1) / N * 2 * Math.PI; s += Math.hypot(Math.cos(th) * R(th) - Math.cos(tp) * R(tp), Math.sin(th) * R(th) - Math.sin(tp) * R(tp)); }
      for (let j = 0; j <= F; j++) { const v = j / F, r = R(th) + perfil(v), y = alto(th) * v; P.push(Math.cos(th) * r, y, Math.sin(th) * r); U.push(s / anchoDibujo, v); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < F; j++) { const a = i * (F + 1) + j, b = a + F + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat || L(0xffffff, { map: tex, side: THREE.DoubleSide })); G.add(m); return m; }
  /* anillo horizontal (cubierta) entre dos radios por ángulo, con altura por ángulo */
  function anilloCubierta(G, Rf, Ri, y, mat, caidaDentro) { const N = 120, P = [], I = [];
    for (let i = 0; i <= N; i++) { const th = i / N * 2 * Math.PI; P.push(Math.cos(th) * Rf(th), y(th), Math.sin(th) * Rf(th), Math.cos(th) * Ri(th), y(th) - (caidaDentro || 0), Math.sin(th) * Ri(th)); }
    for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); G.add(m); return m; }

  /* ===== Estadio Metropolitano (Atlético de Madrid, 2017): la grada oeste es la vieja Peineta, más alta; cubierta de membrana blanca colgada de un anillo de cables,
     que se ve casi traslúcida; fachada de vidrio y lamas blancas; asientos rojos con franjas blancas ===== */
  function metropolitano() {
    const P = PL.metropolitano, alto = th => { const w = Math.max(0, -Math.cos(th)); return 34 + 20 * Math.pow(w, 2.2); };   // oeste (la Peineta) hasta ~54 m
    const piel = lienzo(256, 256, (g, w, h) => { g.fillStyle = '#e9ecee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#d5dadd' : '#f6f7f8'; g.fillRect(i * w / 8, 0, w / 8, h); }
      g.fillStyle = '#2c3a46'; for (const y of [0.18, 0.5]) g.fillRect(0, h * (1 - y) - h * 0.08, w, h * 0.08); g.fillStyle = 'rgba(40,50,60,0.6)'; for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, 0, 2, h); });
    return estadio({ ext: P.ext, inn: P.inn, campo: P.campo, alto, asientos: [0xb72430, 0xa51f2a], palco: 0x2a3540,
      dibujo: (th, f) => { const s = Math.floor(((th / (2 * Math.PI)) * 120)) % 12; return new THREE.Color(s < 2 && f > 0.4 ? 0xeeeeee : (f > 0.68 ? 0xb72430 : 0xa51f2a)); },
      piel: (G, R, al) => { anilloVertical(G, R, th => al(th) - 2, piel, v => -1.5 + 1.5 * Math.sin(v * Math.PI * 0.5), 24);
        // la Peineta: el lomo curvo de hormigón de la grada oeste, que asoma por encima de la piel
        const lomo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76), L(0xd8d3c8, { side: THREE.DoubleSide })); lomo.scale.set(R(Math.PI) - 4, 12, R(Math.PI) - 4); lomo.position.y = al(Math.PI) - 4; G.add(lomo); },
      cubierta: (G, R, Ri, al) => { const memb = L(0xf3f4f2, { transparent: true, opacity: 0.82, side: THREE.DoubleSide }), y = th => al(th) + 6;
        anilloCubierta(G, th => R(th) + 1, th => Ri(th) - 4, y, memb, 4);
        // anillo de tracción interior y costillas radiales
        anilloCubierta(G, th => Ri(th) - 3, th => Ri(th) - 5, th => y(th) - 4, L(0x6c7073, { side: THREE.DoubleSide }), 0.6);
        const cost = []; for (let i = 0; i < 60; i++) { const th = i / 60 * 2 * Math.PI, r0 = Ri(th) - 4, r1 = R(th) + 1, rm = (r0 + r1) / 2, ln = r1 - r0; cost.push([Math.cos(th) * rm, y(th) - 2 + 0.3, Math.sin(th) * rm, -th, ln, 0.5, 0.5]); }
        EG.monumentos.util.instancias(G, new THREE.BoxGeometry(1, 1, 1), L(0xb8bcbf), cost.map(([x, yy, z, r, a, b, c]) => [x, yy, z, r, a, b, c])); } }); }

  /* ===== Estadio Santiago Bernabéu (reforma 2024): piel continua de lamas de acero que envuelve fachada y cubierta, abombada; cubierta fija sobre las gradas
     y la retráctil recogida en el fondo sur; asientos claros ===== */
  function bernabeu() {
    const P = PL.bernabeu, alto = th => 44;
    const lamas = lienzo(512, 256, (g, w, h) => { g.fillStyle = '#c9cdd0'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 64; i++) { const x = i * w / 64, cl = 190 + ((i * 37) % 5) * 9; g.fillStyle = `rgb(${cl},${cl + 3},${cl + 6})`; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 8) g.lineTo(x + Math.sin(y / h * Math.PI * 2 + i * 0.4) * 3, y); for (let y = h; y >= 0; y -= 8) g.lineTo(x + w / 64 - 2 + Math.sin(y / h * Math.PI * 2 + i * 0.4) * 3, y); g.fill(); }
      g.fillStyle = 'rgba(30,35,40,0.35)'; g.fillRect(0, h * 0.9, w, h * 0.1); });
    return estadio({ ext: P.ext, inn: P.inn, campo: P.campo, alto, asientos: [0xd9dde1, 0xc9ced3], palco: 0x232a30,
      piel: (G, R, al) => { anilloVertical(G, R, th => al(th) + 4, lamas, v => 2.5 * Math.sin(v * Math.PI) - 1, 30);
        // el borde redondeado donde la piel pasa de fachada a cubierta
        anilloCubierta(G, th => R(th) - 1, th => R(th) - 10, th => al(th) + 4, L(0xc4c8cb, { side: THREE.DoubleSide }), -1.5); },
      cubierta: (G, R, Ri, al) => { const mat = L(0xb9bec2, { side: THREE.DoubleSide }); anilloCubierta(G, th => R(th) - 9, th => Ri(th) - 3, th => al(th) + 5.5, mat, 3);
        // la cubierta retráctil, recogida sobre el fondo: paneles paralelos
        const [cx, cz, an] = P.campo; for (let k = 0; k < 6; k++) { const d = 40 + k * 3.2, p = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 80), L(k % 2 ? 0xaeb3b7 : 0xc3c8cb)); p.position.set(cx + Math.cos(an) * d, al(0) + 3.5 - k * 0.15, cz + Math.sin(an) * d); p.rotation.y = -an; G.add(p); } } }); }

  MONU.metropolitano = ['Estadio Metropolitano', () => { const G = metropolitano(); G.userData = { params: { tipo: 'Estadio Metropolitano', planta: 'OSM, 252 × 287 m', partes: 'grada oeste de la Peineta (54 m), cubierta de membrana, asientos rojos' } }; return G; }];
  MONU.bernabeu = ['Estadio Santiago Bernabéu', () => { const G = bernabeu(); G.userData = { params: { tipo: 'Estadio Santiago Bernabéu (reforma)', planta: 'OSM, 246 × 225 m', partes: 'piel de lamas abombada, cubierta fija y la retráctil recogida en el fondo' } }; return G; }];
  { const c = EG.CATEGORIAS.find(x => x.id === 'monumentos'); if (c && !c.zonas.some(z => z[0] === 'metropolitano')) { c.zonas.push(['metropolitano', MONU.metropolitano[0]]); c.unica.push('metropolitano'); } }
})();
/* Piezas fijas para el simulador (PRUEBA RED, 2-dic): los monumentos de la galería en su sitio de OSM y la finca de Carlos en su parcela catastral.
   az = rumbo (grados desde el norte, en el sentido del reloj) hacia el que apunta el eje +x del modelo. r = radio en el que no se ponen edificios de OSM/IGN.
   sonda = media anchura para buscar el suelo más bajo. tab: el modelo se apoya por el tablero (puentes). */
(function () {
  'use strict';
  const MF = [
    { k: 'manzanares', nombre: 'Castillo de Manzanares el Real', lat: 40.727174, lon: -3.862065, az: 60, r: 40, sonda: 30 },
    { k: 'paular', nombre: 'Monasterio de El Paular', lat: 40.888648, lon: -3.887764, az: 90, r: 90, sonda: 70 },
    { k: 'alcazar', nombre: 'Alcázar de Segovia', lat: 40.952472, lon: -4.132472, az: 114, r: 70, sonda: 50 },
    { k: 'catSegovia', nombre: 'Catedral de Segovia', lat: 40.950191, lon: -4.12568, az: 90, r: 65, sonda: 55 },
    { k: 'granja', nombre: 'Palacio de La Granja', lat: 40.89762, lon: -4.004847, az: 43, r: 85, sonda: 70 },
    { k: 'escorial', nombre: 'Monasterio de El Escorial', lat: 40.58904, lon: -4.147924, az: 90, r: 125, sonda: 100 },
    { k: 'torija', nombre: 'Castillo de Torija', lat: 40.743139, lon: -3.031527, az: 90, r: 30, sonda: 22 },
    { k: 'jadraque', nombre: 'Castillo de Jadraque', lat: 40.918178, lon: -2.934551, az: 20, r: 70, sonda: 60 },
    { k: 'atienza', nombre: 'Castillo de Atienza', lat: 41.200262, lon: -2.874112, az: 173, r: 80, sonda: 70 },
    { k: 'palacioReal', nombre: 'Palacio Real', lat: 40.417996, lon: -3.714374, az: 90, r: 80, sonda: 66 },
    { k: 'almudena', nombre: 'Catedral de la Almudena', lat: 40.415607, lon: -3.714572, az: 180, r: 65, sonda: 55 },
    { k: 'prado', nombre: 'Museo del Prado', lat: 40.413914, lon: -3.692156, az: 180, r: 110, sonda: 100 },
    { k: 'bancoEspana', nombre: 'Banco de España', lat: 40.418085, lon: -3.695176, az: 0, r: 80, sonda: 75 },
    { k: 'bernabeu', nombre: 'Estadio Santiago Bernabéu', lat: 40.4529856, lon: -3.6882665, az: 90, r: 135, sonda: 115 },
    { k: 'metropolitano', nombre: 'Estadio Metropolitano', lat: 40.4362013, lon: -3.5995413, az: 90, r: 150, sonda: 130 },
    { k: 'debod', nombre: 'Templo de Debod', lat: 40.424022, lon: -3.71775, az: 0, r: 40, sonda: 30 },
    { k: 'cibeles', nombre: 'Fuente de Cibeles', lat: 40.419335, lon: -3.6930953, az: 90, r: 0, sonda: 12 },
    { k: 'neptuno', nombre: 'Fuente de Neptuno', lat: 40.4152552, lon: -3.6941579, az: 0, r: 0, sonda: 10 },
    { k: 'apolo', nombre: 'Fuente de Apolo', lat: 40.417212, lon: -3.693899, az: 0, r: 0, sonda: 8 },
    { k: 'angelCaido', nombre: 'Fuente del Ángel Caído', lat: 40.4110484, lon: -3.6825463, az: 90, r: 0, sonda: 8 },
    { k: 'alcachofa', nombre: 'Fuente de la Alcachofa', lat: 40.415408, lon: -3.684222, az: 90, r: 0, sonda: 7 },
    { k: 'piruli', nombre: 'Torrespaña (el Pirulí)', lat: 40.420278, lon: -3.664167, az: 90, r: 20, sonda: 15 },   // 15-dic: hecho a mano (piruli)
    { k: 'antiguaVicalvaro', nombre: 'Iglesia de Santa María la Antigua', lat: 40.40140, lon: -3.60487, az: 84, r: 27, sonda: 22 },   // 14-dic: hecha a mano (iglesiaAntigua); quita las cajas del Catastro de su solar
    // R30 (Carlos: «en la v399 está bien colocado»): el Palacio de Cristal hecho a mano sale con el estanque al revés y la bici dentro; vuelve el de la v399 (planta y estanque del mapa)
    { k: 'alfonsoXII', nombre: 'Monumento a Alfonso XII', lat: 40.417314, lon: -3.68307, az: 270, r: 0, sonda: 30, sinAgua: 1 },
    { k: 'atocha', nombre: 'Estación de Atocha', lat: 40.406994, lon: -3.691247, az: 150, r: 85, sonda: 75 },
    { k: 'principePio', nombre: 'Estación de Príncipe Pío', lat: 40.421264, lon: -3.719074, az: 2, r: 80, sonda: 75 },
    { k: 'pSegovia', nombre: 'Puente de Segovia', lat: 40.413945, lon: -3.722906, az: 90, r: 0, sonda: 10, tab: 13, largo: 150 },
    { k: 'pToledo', nombre: 'Puente de Toledo', lat: 40.399625, lon: -3.714924, az: 19, r: 0, sonda: 10, tab: 12, largo: 150 },
    { k: 'pRey', nombre: 'Puente del Rey', lat: 40.418845, lon: -3.72198, az: 153, r: 0, sonda: 6, tab: 7, largo: 48 },
    { k: 'pFranceses', nombre: 'Puente de los Franceses', lat: 40.433667, lon: -3.735766, az: 96, r: 0, sonda: 6, tab: 14, largo: 120 },
    { k: 'pArganzuela', nombre: 'Pasarela de Arganzuela', lat: 40.398088, lon: -3.71122, az: 35, r: 0, sonda: 6, tab: 6 }];   // 29-dic P171: los puentes cáscara van en puentes-rio.js, a la altura del camino
  // lo que estos sustituyen en recursos/hitos.js (por nombre)
  const TAPAN = new Set(['Palacio Real', 'Catedral de la Almudena', 'Museo del Prado (Edificio Villanueva)', 'Banco de España', 'Príncipe Pío', 'Castillo de Manzanares el Real',
    'Fuente de Cibeles', 'Fuente de Neptuno', 'Fuente del Ángel Caído', 'Puente de Toledo', 'Puente de Segovia', 'Puente del Rey', 'Monumento a Alfonso XII']);
  const AGUAS = new Set([0x4f8fa8, 0x5f8fa8, 0x5e9fb8, 0x5fc3e4, 0x4f8fa8]);
  /* el modelo de la galería sin sus explanadas (las pone el terreno), salvo el agua de estanques y fuentes; en los puentes, también sin río (lo pone la C5) */
  function fabricar(k, puente) { if (k === 'antiguaVicalvaro') return iglesiaAntigua(); if (k === 'piruli') return piruli(); const M = window.EdificiosGen && EdificiosGen.monumentos && EdificiosGen.monumentos.MONU[k]; if (!M) return null; const G = M[1](), quitar = [];
    /* R20c (Carlos: «se ve enterrada la bici», en Torija): fuera TODAS las losas finas y anchas a ras de suelo (explanadas, céspedes, agua de río), midiendo su caja real
       —están hechas con cajas de 1 m escaladas, así que el tamaño de la geometría no sirve—. El terreno y las calles las pone el simulador. Se queda el agua de fuentes y estanques propios. */
    G.updateMatrixWorld(true); G.traverse(o => { if (!o.isMesh || !o.geometry || o.geometry.type === 'PlaneGeometry') return; const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = o.material && o.material.color ? o.material.color.getHex() : 0;
      if (s.y <= 0.15 && Math.max(s.x, s.z) > 18 && bb.min.y < 0.3 && (puente || k === 'alfonsoXII' || !AGUAS.has(c))) quitar.push(o); });
    for (const o of quitar) o.parent.remove(o); G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return G; }

  /* ===== la finca de Carlos en Ventosilla, en su parcela catastral 1901401 (887 m²), con su casa en su sitio y su garaje ===== */
  const PARCELA = [[41.1833277, -3.6946809], [41.1833563, -3.6947009], [41.1834393, -3.6947998], [41.1834318, -3.6948189], [41.1835667, -3.6949214], [41.1836809, -3.6947206], [41.183385, -3.6943722]];
  /* R20b (Carlos, 2-dic, sobre la foto): «la casa es paralela a la pared de la entrada y deja un pasillo por detrás; el cobertizo es paralelo a la pared;
     la entrada está hacia dentro y más al norte, en la parte izquierda de la pared; en estas rayas hay unas sabinas jóvenes y unas arizónicas».
     Paredes (de la parcela, en orden): 0-3 la del SO con su quiebro (detrás de la casa), 4 la corta del NO (cobertizo), 5 la larga del NE (entrada), 6 la del S. */
  const FINCA = { lat: 41.1834903, lon: -3.694669, casa: { lat: 41.183448, lon: -3.694681, rumbo: 318, largo: 13.5, ancho: 9.2 },
    puerta: { lado: 5, t: 0.33, hueco: 3.6, fondo: 3 },            // a un tercio de la pared del NE contando desde la esquina norte, metida 3 m hacia dentro
    cobertizo: { lado: 4, desde: 0.8, largo: 9, fondo: 4.5, alto: 2.7 },   // apoyado en la pared del NO, empezando junto a la esquina oeste
    arboles: [{ lado: 5, t0: 0.02, t1: 0.27 }, { lado: 4, t0: 0.72, t1: 0.98 }] };   // de la entrada a la esquina norte y un trozo de la pared del NO
  function local(la, lo) { const c = Math.cos(FINCA.lat * Math.PI / 180); return [(lo - FINCA.lon) * c * 111320, -(la - FINCA.lat) * 110574]; }
  function fabricarFinca(hR) {   // hR(x, z): altura del suelo en coordenadas locales, relativa al centro
    const G = new THREE.Group(), U = EdificiosGen.util, piedra = EdificiosGen.monumentos.util.matPiedra('granito', 0xf4eee2), canto = new THREE.MeshLambertMaterial({ color: 0xd6ccb8 }), negro = new THREE.MeshLambertMaterial({ color: 0x1d1e20 });
    const P = PARCELA.map(([la, lo]) => local(la, lo)), n = P.length;
    let cx0 = 0, cz0 = 0; for (const [x, z] of P) { cx0 += x / n; cz0 += z / n; }
    // marco de cada pared: punto a lo largo (t, 0..1) y hacia dentro (v, en metros)
    const lado = i => { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % n], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; let nx = -uz, nz = ux; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if ((cx0 - mx) * nx + (cz0 - mz) * nz < 0) { nx = -nx; nz = -nz; }
      return { L, ang: -Math.atan2(uz, ux), rumbo: Math.atan2(ux, -uz) * 180 / Math.PI, en: (t, v) => [ax + ux * t * L + nx * v, az + uz * t * L + nz * v] }; };
    const muro = (x0, z0, x1, z1, h0) => { const l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.2) return; const a = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const m = U.caja(l, 2.5, 0.5, piedra, cx, h0 + 0.65, cz); m.rotation.y = a; G.add(m); const t = U.caja(l + 0.1, 0.12, 0.62, canto, cx, h0 + 1.96, cz); t.rotation.y = a; G.add(t); };
    // césped dentro de la parcela
    const sh = new THREE.Shape(); P.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); const ces = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshLambertMaterial({ color: 0x7d8c4c })); ces.rotation.x = -Math.PI / 2; ces.position.y = 0.04; ces.receiveShadow = true; G.add(ces);
    // muro de piedra con albardilla; en la pared del NE, la entrada metida hacia dentro: dos muros de costado y la puerta negra de dos hojas al fondo
    for (let i = 0; i < n; i++) { const W = lado(i), [ax, az] = W.en(0, 0), [bx, bz] = W.en(1, 0), h0 = Math.min(hR(ax, az), hR(bx, bz));
      if (i !== FINCA.puerta.lado) { muro(ax, az, bx, bz, h0); continue; }
      const p = FINCA.puerta, a0 = p.t - p.hueco / 2 / W.L, a1 = p.t + p.hueco / 2 / W.L;
      muro(ax, az, ...W.en(a0, 0), h0); muro(...W.en(a1, 0), bx, bz, h0);
      for (const t of [a0, a1]) { muro(...W.en(t, 0), ...W.en(t, p.fondo), h0); const [px, pz] = W.en(t, p.fondo); G.add(U.caja(0.7, 2.4, 0.7, piedra, px, h0 + 1.2, pz)); }
      for (const s of [-1, 1]) { const [hx, hz] = W.en(p.t + s * p.hueco / 4 / W.L, p.fondo), h = U.caja(p.hueco / 2 - 0.1, 1.9, 0.08, negro, hx, h0 + 0.95, hz); h.rotation.y = W.ang; G.add(h); }
      const [sx, sz] = W.en(p.t, p.fondo / 2), suelo = U.caja(p.hueco, 0.06, p.fondo, new THREE.MeshLambertMaterial({ color: 0x9a948a }), sx, h0 + 0.05, sz); suelo.rotation.y = W.ang; G.add(suelo); }
    // la casa (el modelo de la v314): paralela a la pared de la entrada, mirando hacia ella, con el pasillo detrás junto a la pared del SO
    if (typeof obraEdif === 'function' && typeof casaCarlos === 'function') { const O = obraEdif(), c = FINCA.casa, hx = c.largo / 2, hz = c.ancho / 2; casaCarlos(O, -hx, -hz, hx, hz);
      const H = grupoSingular({ partes: O.cerrar(Object.assign({}, matsCasa(), { mampuesto: matMampuesto() })) }), [x, z] = local(c.lat, c.lon); H.position.set(x, hR(x, z) - 0.05, z); H.rotation.y = (90 - c.rumbo) * Math.PI / 180; G.add(H); }
    // el cobertizo, paralelo a la pared del NO y apoyado en ella: paredes blancas y tejado de teja a un agua que vierte hacia dentro
    /* 9-dic (Carlos: «el tejado del cobertizo está despegado de las paredes»): el tejado a un agua arranca a la altura del alero (fuera de las paredes) y no tenía hastiales: quedaba un hueco todo alrededor.
       Ahora las paredes tienen el perfil exacto de la pendiente y llegan al tejado, y bajan 1 m bajo el suelo para no flotar en la ladera */
    { const k = FINCA.cobertizo, W = lado(k.lado), t0 = k.desde / W.L, tm = t0 + k.largo / 2 / W.L, [gx, gz] = W.en(tm, 0.3 + k.fondo / 2), y = hR(gx, gz), rot = (90 - W.rumbo) * Math.PI / 180;
      const dT = k.fondo + 0.5, vu = 0.3, D = dT / 2 + vu, hh = 0.7 * (2 * D) / dT, yR = z => hh * (D - z) / (2 * D), f = k.fondo / 2;
      const sh = new THREE.Shape(); sh.moveTo(f, -1); sh.lineTo(f, k.alto + yR(f) - 0.02); sh.lineTo(-f, k.alto + yR(-f) - 0.02); sh.lineTo(-f, -1); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: k.largo, bevelEnabled: false }); geo.translate(0, 0, -k.largo / 2); geo.rotateY(-Math.PI / 2);
      const C = new THREE.Group(); C.position.set(gx, y, gz); C.rotation.y = rot;
      const caja = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xf1efe9 })); caja.castShadow = caja.receiveShadow = true; C.add(caja);
      const t = U.tejado({ w: k.largo + 0.5, d: dT, h: 0.7, forma: 'una', vuelo: vu, tipo: 'tejaVieja', semilla: 4 }); t.position.y = k.alto; C.add(t); G.add(C); }
    /* sabinas jóvenes y arizónicas en fila junto al muro. 9-dic (Carlos: «los árboles de la finca hay que ponerlos de los que tenemos»): las sabinas del probador (arboles-nuevos.js);
       si aún no han cargado, se ven las de antes y se cambian solas en cuanto llegan */
    { const gA = new THREE.ConeGeometry(1, 1, 9), gS = new THREE.IcosahedronGeometry(1, 1), gT = new THREE.CylinderGeometry(0.08, 0.12, 1, 6),
        mA = new THREE.MeshLambertMaterial({ color: 0x5e786a }), mS = new THREE.MeshLambertMaterial({ color: 0x3f5638 }), mT = new THREE.MeshLambertMaterial({ color: 0x5a4632 });
      const VIEJOS = new THREE.Group(), PTS = []; G.add(VIEJOS);
      let k = 0; for (const f of FINCA.arboles) { const W = lado(f.lado), paso = 2.2 / W.L;
        for (let t = f.t0; t <= f.t1; t += paso, k++) { const [x, z] = W.en(t, 1.4), y = hR(x, z), r = Math.sin(k * 12.9898) * 43758.5453 % 1, q = Math.abs(r); PTS.push([x, y, z, k % 2 === 0, q, k]);
          if (k % 2 === 0) { const h = 4.2 + q * 1.6, a = new THREE.Mesh(gA, mA); a.scale.set(0.95 + q * 0.3, h, 0.95 + q * 0.3); a.position.set(x, y + 0.3 + h / 2, z); VIEJOS.add(a); const tr = new THREE.Mesh(gT, mT); tr.scale.y = 0.6; tr.position.set(x, y + 0.3, z); VIEJOS.add(tr); }
          else { const h = 1.3 + q * 0.9; for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(gS, mS), s = h * (0.42 - j * 0.07); b.scale.set(s * (1.1 - q * 0.2), s * 1.2, s); b.position.set(x + (j - 1) * 0.15 * h, y + s + j * h * 0.28, z + ((j * 7) % 3 - 1) * 0.12 * h); VIEJOS.add(b); } } } }
      const poblar = () => { const AN = window.ARBOLES_NUEVOS; if (!AN || !AN.partes) return false; const NU = new THREE.Group(); NU.name = 'sabinas finca';
        for (const [x, y, z, alta, q, kk] of PTS) { const r = AN.partes('sabina', 'verano', alta ? 2 : 1); if (!r) return false; const L = Array.isArray(r) ? r : r.partes; if (!L || !L.length) return false;
          const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = (kk * 2.399) % 6.283; g.scale.setScalar(alta ? 1.0 + q * 0.3 : 0.8 + q * 0.4); const MV = AN.matVar ? AN.matVar('sabina', alta ? 2 : 1) : null;   /* las piezas vienen a 1 m de alto: la altura va en matVar */
          for (const p of L) { const m = new THREE.Mesh(p.geo, p.mat || p.src); if (MV) { m.matrixAutoUpdate = false; m.matrix.copy(MV); } m.castShadow = m.receiveShadow = true; g.add(m); } NU.add(g); }
        G.remove(VIEJOS); G.add(NU); return true; };
      if (!poblar()) { let n = 0; const iv = setInterval(() => { n++; let ok = false; try { ok = poblar(); } catch (e) {} if (ok || n > 120) clearInterval(iv); }, 1000); } }
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    G.userData = { nombre: 'Finca de Carlos (Ventosilla)' }; return G; }


  /* 14-dic (Carlos: «la iglesia de Santa María la Antigua en Vicálvaro no tiene figura… se puede modelizar», con 4 fotos y la vista aérea): hecha a mano.
     Nave de tres naves (38 × 22 m, alero a 12 m) de ladrillo con cajones de mampostería abajo, frontón con óculo y portada de piedra en los pies (oeste),
     cabecera poligonal al este, torre de cinco cuerpos en la esquina noroeste (reloj, balcones de reja de las campanas, linterna y chapitel), sacristía baja al norte.
     Ejes locales: +x = este (cabecera), +z = sur; el suelo en y = 0 */
  function iglesiaAntigua() { const T3 = THREE, G = new T3.Group();
    const tex = (w, h, dib) => { const c = document.createElement('canvas'); c.width = w; c.height = h; dib(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return t; };
    const ladrillo = (g, w, h, base) => { g.fillStyle = '#d8c4ae'; g.fillRect(0, 0, w, h); const fh = h / 28; for (let f = 0; f < 28; f++) for (let x = -(f % 2) * 8; x < w; x += 16) { const k = (Math.sin(f * 7.1 + x * 0.37) + 1) / 2; g.fillStyle = base[Math.floor(k * base.length) % base.length]; g.fillRect(x + 1, f * fh + 1, 14, fh - 1.5); } };
    const ROJOS = ['#b4654a', '#a85c43', '#bf6f52', '#9e563f', '#c27858'];
    const tLad = tex(128, 128, (g, w, h) => ladrillo(g, w, h, ROJOS));
    const tMix = tex(256, 256, (g, w, h) => { ladrillo(g, w, h, ROJOS); for (const [x0, y0] of [[20, 30], [148, 30], [20, 158], [148, 158]]) { g.fillStyle = '#6f6358'; g.fillRect(x0, y0, 88, 70); for (let k = 0; k < 40; k++) { const v = 90 + Math.floor(Math.random() * 60); g.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 18) + ')'; g.beginPath(); g.ellipse(x0 + 6 + Math.random() * 76, y0 + 6 + Math.random() * 58, 4 + Math.random() * 7, 3 + Math.random() * 5, Math.random() * 3, 0, 7); g.fill(); } } });   /* aparejo toledano: cajones de mampostería entre ladrillo */
    const tTeja = tex(64, 64, (g, w, h) => { g.fillStyle = '#9a5a3e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = '#b06a48'; g.fillRect(x + 1, 0, 5, h); } for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(60,30,20,0.35)'; g.fillRect(0, y, w, 2); } });
    const mL = new T3.MeshLambertMaterial({ map: tLad }), mM = new T3.MeshLambertMaterial({ map: tMix }), mT = new T3.MeshLambertMaterial({ map: tTeja, side: T3.DoubleSide }), mP = new T3.MeshLambertMaterial({ color: 0x9d968a }), mN = new T3.MeshLambertMaterial({ color: 0x24221f }), mH = new T3.MeshLambertMaterial({ color: 0x3a3836 }), mB = new T3.MeshLambertMaterial({ color: 0xf1eee6 }), mPu = new T3.MeshLambertMaterial({ color: 0x6f747a });
    const caja = (w, h, d, m, x, y, z, rep) => { const g = new T3.BoxGeometry(w, h, d), uv = g.attributes.uv, R = rep || 2; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / R, uv.getY(i) * dims[f][1] / R); } const o = new T3.Mesh(g, m); o.position.set(x, y, z); G.add(o); return o; };
    const L = 38, W = 22, H = 12, X0 = -L / 2;
    // nave: abajo mampostería y ladrillo (7 m), arriba ladrillo
    caja(L, 7, W, mM, 0, 3.5, 0, 4); caja(L, H - 7, W, mL, 0, 7 + (H - 7) / 2, 0);
    caja(L + 0.4, 0.35, W + 0.4, mL, 0, H, 0);   /* cornisa */
    caja(L - 2, 0.9, W + 1.2, mP, 0, 0.45, 0);   /* zócalo de piedra */
    // tejado a dos aguas (cumbrera este-oeste) y piñón con óculo en los pies
    { const sh = new T3.Shape(); sh.moveTo(-W / 2 - 0.6, 0); sh.lineTo(W / 2 + 0.6, 0); sh.lineTo(0, 5.2); sh.lineTo(-W / 2 - 0.6, 0); const g = new T3.ExtrudeGeometry(sh, { depth: L + 0.8, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(X0 - 0.4, H + 0.15, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); G.add(new T3.Mesh(g, mT));
      const sg = new T3.Shape(); sg.moveTo(-W / 2 + 0.5, 0); sg.lineTo(W / 2 - 0.5, 0); sg.lineTo(0, 4.9); const pg = new T3.ShapeGeometry(sg); const uv2 = pg.attributes.uv; for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getX(i) / 2, uv2.getY(i) / 2); const pn = new T3.Mesh(pg, mL); pn.rotation.y = -Math.PI / 2; pn.position.set(X0 - 0.05, H + 0.2, 0); G.add(pn);
      const oc = new T3.Mesh(new T3.CircleGeometry(0.75, 20), mN); oc.rotation.y = -Math.PI / 2; oc.position.set(X0 - 0.08, H + 2.1, 0); G.add(oc); }
    // portada de piedra (pies, oeste) y puerta en arco; segunda puerta al sur
    caja(0.6, 5.2, 4.4, mP, X0 - 0.3, 2.6, 0); caja(0.2, 3.6, 2.4, mPu, X0 - 0.62, 1.8, 0); { const ar = new T3.Mesh(new T3.CircleGeometry(1.2, 16, 0, Math.PI), mPu); ar.rotation.y = -Math.PI / 2; ar.position.set(X0 - 0.73, 3.6, 0); G.add(ar); }
    for (const zz of [-1.6, 1.6]) { const b = new T3.Mesh(new T3.SphereGeometry(0.3, 10, 8), mP); b.position.set(X0 - 0.35, 5.6, zz); G.add(b); }
    caja(3.6, 4.4, 0.5, mP, 4, 2.2, W / 2 + 0.25); caja(2.2, 3.2, 0.2, mPu, 4, 1.6, W / 2 + 0.55);
    // ventanas con reja (oscuras) en el lado sur y en los pies
    for (const xx of [-12, -4, 12]) caja(1.3, 1.8, 0.15, mN, xx, 4.2, W / 2 + 0.1); for (const xx of [-12, 12]) caja(1.4, 2.2, 0.15, mN, xx, 9, W / 2 + 0.1);
    for (const zz of [-6.5, 6.5]) caja(0.15, 1.8, 1.3, mN, X0 - 0.1, 4.2, zz); caja(0.15, 2.4, 1.8, mN, X0 - 0.1, 9.6, 0);
    // cabecera poligonal (media octogonal) al este, con su tejado
    { const r = 7.2, cab = new T3.Mesh(new T3.CylinderGeometry(r, r, H + 1, 8, 1, false, 0, Math.PI), mL); cab.rotation.y = Math.PI; cab.position.set(L / 2, (H + 1) / 2, 0); G.add(cab);
      const tc = new T3.Mesh(new T3.ConeGeometry(r + 0.5, 4.6, 8, 1, false, 0, Math.PI), mT); tc.rotation.y = Math.PI; tc.position.set(L / 2, H + 1 + 2.3, 0); G.add(tc); }
    // sacristía baja al norte, junto a la cabecera
    caja(12, 6, 7, mM, 9, 3, -W / 2 - 3.5, 4); { const sh = new T3.Shape(); sh.moveTo(-3.8, 0); sh.lineTo(3.8, 0); sh.lineTo(0, 2); const g = new T3.ExtrudeGeometry(sh, { depth: 12.4, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(9 - 6.2, 6, -W / 2 - 3.5); G.add(new T3.Mesh(g, mT)); }
    // torre: 5 cuerpos en la esquina noroeste (sobresale de los pies), con impostas
    { const tx = X0 + 2.2, tz = -W / 2 + 2.2, A = 6.6; let y = 0; const cuerpos = [[9, A, mM], [7.5, A, mL], [6.5, A, mL], [6, A, mL], [4.2, 5.2, mL]];
      for (let i = 0; i < cuerpos.length; i++) { const [h, a, m] = cuerpos[i]; caja(a, h, a, m, tx, y + h / 2, tz, i === 0 ? 4 : 2); y += h; caja(a + 0.5, 0.35, a + 0.5, mL, tx, y, tz);
        if (i === 2) for (const [dx, dz, ry] of [[-a / 2 - 0.05, 0, -Math.PI / 2], [0, a / 2 + 0.05, 0]]) { const rl = new T3.Mesh(new T3.CircleGeometry(0.55, 20), mB); rl.rotation.y = ry; rl.position.set(tx + dx, y - 1.6, tz + dz); G.add(rl); const ag = new T3.Mesh(new T3.PlaneGeometry(0.06, 0.45), mN); ag.rotation.y = ry; ag.position.set(tx + dx * 1.004, y - 1.5, tz + dz * 1.004); G.add(ag); }   /* reloj */
        if (i === 1 || i === 3 || i === 4) for (const [dx, dz, sx, sz] of [[-a / 2, 0, 0.2, 1.4], [a / 2, 0, 0.2, 1.4], [0, -a / 2, 1.4, 0.2], [0, a / 2, 1.4, 0.2]]) { const hh = i === 4 ? 1.9 : 2.8; caja(sx, hh, sz, mN, tx + dx, y - h / 2 + 0.2, tz + dz);
          if (i === 1) { const bx = caja(sx ? 0.9 : 1.6, 0.08, sz ? 0.9 : 1.6, mH, tx + dx * 1.13, y - h / 2 - 1.3, tz + dz * 1.13); for (let q = -2; q <= 2; q++) caja(sx ? 0.05 : 0.05, 1.5, 0.05, mH, tx + dx * 1.13 + (sz ? q * 0.38 : (dx > 0 ? 0.42 : -0.42)), y - h / 2 - 0.55, tz + dz * 1.13 + (sx ? q * 0.38 : (dz > 0 ? 0.42 : -0.42))); } } }   /* vanos de las campanas; balcones de reja en el segundo cuerpo */
      // linterna con chapitel de pizarra, bola y veleta
      caja(2.6, 2.6, 2.6, mH, tx, y + 1.3, tz); for (const [dx, dz, sx, sz] of [[-1.3, 0, 0.1, 1], [1.3, 0, 0.1, 1], [0, -1.3, 1, 0.1], [0, 1.3, 1, 0.1]]) caja(sx, 1.5, sz, mN, tx + dx, y + 1.3, tz + dz); y += 2.6;
      const ch = new T3.Mesh(new T3.ConeGeometry(2.1, 2.4, 4), mH); ch.rotation.y = Math.PI / 4; ch.position.set(tx, y + 1.2, tz); G.add(ch); y += 2.4;
      const bo = new T3.Mesh(new T3.SphereGeometry(0.35, 10, 8), mH); bo.position.set(tx, y + 0.25, tz); G.add(bo); caja(0.08, 2.2, 0.08, mN, tx, y + 1.4, tz); caja(0.08, 0.08, 0.9, mN, tx, y + 2.0, tz); }
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); G.userData = { nombre: 'Iglesia de Santa María la Antigua (Vicálvaro)' }; return G; }

  /* 15-dic (Carlos: «falta modelizar el Pirulí en Madrid»): Torrespaña, hecha a mano. 220 m de hormigón y 232 m con la antena (RTVE, 1982); zapata de 29,5 m.
     Fuste de hormigón que se estrecha, «cabeza» de piruleta de 120 a 168 m con anillos de paneles blancos y franjas de cristal, remate de hormigón y mástil de antena en bandas rojas y blancas. Suelo en y = 0 */
  function piruli() { const T3 = THREE, G = new T3.Group();
    const mH = new T3.MeshLambertMaterial({ color: 0xb9b6ae }), mB = new T3.MeshLambertMaterial({ color: 0xeeeeea }), mV = new T3.MeshLambertMaterial({ color: 0x3d4752 }), mR = new T3.MeshLambertMaterial({ color: 0xc8342b }), mW = new T3.MeshLambertMaterial({ color: 0xf2f2f2 });
    const torno = (pts, m, seg) => { const g = new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(r, y)), seg || 40); const o = new T3.Mesh(g, m); G.add(o); return o; };
    torno([[0, 0], [14.75, 0], [14.75, 1.2], [9, 2.2], [0, 2.2]], mH);                       // zapata
    torno([[0, 2], [7.2, 2], [6.4, 60], [5.6, 118], [0, 118]], mH);                            // fuste
    // cabeza: perfil de piruleta (ensancha, cuerpo y se cierra) por anillos alternos de paneles y cristal
    const perfil = [[5.6, 118], [8.5, 121], [11.5, 125], [12.6, 130], [12.8, 140], [12.6, 150], [11.8, 158], [9.6, 164], [6.2, 168]];
    for (let k = 0; k < perfil.length - 1; k++) { const [r0, y0] = perfil[k], [r1, y1] = perfil[k + 1], tramos = Math.max(1, Math.round((y1 - y0) / 2.5));
      for (let t = 0; t < tramos; t++) { const a = t / tramos, b = (t + 1) / tramos, ra = r0 + (r1 - r0) * a, rb = r0 + (r1 - r0) * b, ya = y0 + (y1 - y0) * a, yb = y0 + (y1 - y0) * b;
        torno([[ra, ya], [rb, yb]], ((k * 7 + t) % 3 === 1) ? mV : mB); } }
    torno([[0, 140], [12.9, 140], [12.9, 140.6], [0, 140.6]], mH);   // plataforma (la que sobresale)
    torno([[0, 168], [4.2, 168], [3.6, 205], [2.6, 220], [0, 220]], mH);                         // remate de hormigón
    for (let k = 0; k < 6; k++) torno([[0, 220 + k * 2], [1.0 - k * 0.1, 220 + k * 2], [0.95 - k * 0.1, 222 + k * 2], [0, 222 + k * 2]], k % 2 ? mW : mR, 16);   // mástil de la antena
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); G.userData = { nombre: 'Torrespaña (el Pirulí)' }; return G; }
  window.MONUMENTOS_FIJOS = MF; window.MONUMENTOS_TAPAN = TAPAN; window.fabricarMonumento = fabricar; window.FINCA_REAL = FINCA; window.fabricarFincaReal = fabricarFinca; window.PARCELA_FINCA = PARCELA;
})();
