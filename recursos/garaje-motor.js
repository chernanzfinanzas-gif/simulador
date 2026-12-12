/* garaje-motor.js · 12-dic (Carlos: «¿dónde está el garaje?… tráelo y lo intentamos colocar con un botón en la pantalla Elige tu salida»).
   El garaje del viejo (v359 bicis con su foto · v362 ropa · v376 la elegida bien marcada y sus características), copiado de index-viejo v400l.
   Se abre con el botón «🚲 Garaje» de la cabecera de «Elige tu salida». La elección se guarda como en el viejo
   (localStorage 'simulador-bici-<usuario>' y 'simulador-ropa-<usuario>'), y el ciclista se monta con ella al salir a la ruta.
   Teclado y mando: flechas moverse · B o Enter elegir · Y bicis/ropa · Z o Esc cerrar. */
(function () {
  const CI = () => window.CICLISTA || {};
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const log = t => { try { (window.C5 || {}).ultimoLog = t; } catch (e) {} };
  /* lo mismo que el viejo y que grupo-motor.js */
  const TIPOS_BICI = { aero: { nombre: 'Aero', kg: 7.8, aire: 0.955, ic: '💨' }, polivalente: { nombre: 'Polivalente', kg: 7.2, aire: 1, ic: '⚖️' }, escaladora: { nombre: 'Escaladora', kg: 6.6, aire: 1.015, ic: '⛰️' } };
  const tipoBici = k => { const P = (CI().BICIS || {})[k] || {}; return P.tipo || (P.modelo === 'clasica' ? 'escaladora' : 'polivalente'); };
  let G = null, rej = null, rr = null, fotosRopa = false, RENDER_ROPA = null;
  const abierto = () => !!G && G.style.display !== 'none';
  function cerrar() { if (G) G.style.display = 'none'; try { const b = document.querySelector('[data-garaje]'); if (b) b.focus(); } catch (e) {} }
  const rejVisible = () => rr && rr.style.display !== 'none' ? rr : rej;
  function enfocar(el) { if (!el) return; el.focus(); el.scrollIntoView({ block: 'nearest' }); }

  async function abrir() { const C = CI(); if (!C.BICIS) { log('garaje: falta el catálogo de bicis'); return; } const U_ = C.U ? C.U() : null;
    if (G) { const ak = C.biciDe(usuario()); rej.querySelectorAll('.bc').forEach(x => x.classList.toggle('sel', x.dataset.k === ak)); G.style.display = 'flex'; enfocar(rejVisible().querySelector('.bc.sel') || rejVisible().querySelector('.bc')); fotosBicis(); if (fotosRopa) fotosDeRopa(rr); return; }
    G = document.createElement('div'); G.id = 'garaje'; G.innerHTML = '<style>#garaje{position:fixed;inset:0;z-index:8000;background:rgba(10,13,18,.985);display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;color:#e9edf1}#garaje h2{margin:18px 24px 6px;font:800 34px/1 "Barlow Condensed","Arial Narrow",sans-serif;text-transform:uppercase}#garaje .sub{margin:0 24px 12px;color:#9aa6b2}#garaje .rej{flex:1;min-height:0;overflow:auto;padding:6px 24px 24px;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));grid-auto-rows:max-content;align-content:start;gap:14px}#garaje .bc{background:#161b22;border:2px solid #30363d;border-radius:12px;cursor:pointer;overflow:hidden}#garaje .bc{position:relative}#garaje .bc.sel{border:4px solid #3fb950;box-shadow:0 0 0 3px rgba(63,185,80,.35)}#garaje .bc .ok{display:none;position:absolute;top:8px;left:8px;background:#3fb950;color:#06210d;font:800 15px Inter,system-ui,sans-serif;padding:4px 10px;border-radius:8px}#garaje .bc.sel .ok{display:block}#garaje .ft{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#garaje .ft span{font-size:15px;font-weight:600;background:#21262d;border-radius:7px;padding:4px 9px;color:#e9edf1}#garaje .ft .v{color:#7ee787}#garaje .nm{font-size:17px!important;font-weight:700}#garaje .pr{display:block;margin-top:6px;font-size:14px;font-weight:400;color:#b8c2cc}#garaje .bc:hover,#garaje .bc:focus{border-color:#58a6ff;outline:0}#garaje .bc:focus{box-shadow:0 0 0 3px #c6f432}#garaje canvas,#garaje .ph{width:100%;aspect-ratio:3/2;display:block;background:linear-gradient(#22303d,#1a222b)}#garaje .nm{padding:8px 10px;font-size:14px}#garaje .x{position:absolute;top:14px;right:20px;font-size:26px;background:none;border:0;color:#e9edf1;cursor:pointer}</style>'
      + '<style>#garaje .tabs{display:flex;gap:8px;margin:0 24px 10px}#garaje .tabs button{font:700 16px Inter,system-ui,sans-serif;padding:7px 16px;border-radius:9px;border:1px solid #30363d;background:#161b22;color:#c9d1d9;cursor:pointer}#garaje .tabs button.on{background:#1f6feb;border-color:#1f6feb;color:#fff}#garaje .gusto{display:flex;gap:10px;padding:8px 10px 10px;flex-wrap:wrap;align-items:center;font-size:13px;color:#9aa6b2}#garaje .gusto input{width:38px;height:26px;border:0;padding:0;background:none;cursor:pointer}#garaje kbd{font:800 12px Inter,sans-serif;padding:2px 7px;border-radius:5px;background:#2b3540;color:inherit;margin-left:6px}#garaje .barra{display:flex;gap:22px;justify-content:center;padding:10px;border-top:1px solid #232a33;font:600 14px Inter,system-ui,sans-serif;color:#c5ccd3}</style>'
      + '<button class="x" title="Cerrar (Esc)">✕</button><h2>🚲 Garaje</h2><div class="tabs"><button data-t="b" class="on">Bicis</button><button data-t="r">Ropa</button></div><div class="sub">Toca una bici o una equipación para elegirla. La elección se guarda para ' + (U_ && U_.nombre || 'ti') + '.</div><div class="rej"></div><div class="rej rr" style="display:none"></div>'
      + '<div class="barra"><span><kbd>← → ↑ ↓</kbd> moverse</span><span><kbd>B</kbd> elegir (Enter)</span><span><kbd>Y</kbd> bicis / ropa</span><span><kbd>Z</kbd> cerrar (Esc)</span></div>';
    document.body.appendChild(G); G.querySelector('.x').onclick = cerrar;
    rej = G.querySelector('.rej'); rr = G.querySelector('.rr'); const actual = C.biciDe(usuario()), ks = Object.keys(C.BICIS);
    G.querySelectorAll('.tabs button').forEach(b => b.onclick = () => pestana(b.dataset.t));
    montarTarjetasRopa(rr);
    for (const k of ks) { const d = document.createElement('div'); d.className = 'bc' + (k === actual ? ' sel' : ''); d.tabIndex = 0; d.dataset.k = k; { const T = TIPOS_BICI[tipoBici(k)]; const PRO = { aero: 'Más rápida en llano y a rueda; pesa más en las subidas', polivalente: 'Equilibrada: va bien en todo', escaladora: 'La más ligera: gana en las subidas, pierde en llano' }[tipoBici(k)] || '', ai = Math.round((1 - T.aire) * 1000) / 10;
        d.innerHTML = '<span class="ok">✓ Elegida</span><div class="ph"></div><div class="nm">' + (k === 'mia' ? 'La de siempre' : C.BICIS[k].nombre) + '<div class="ft"><span>' + T.ic + ' ' + T.nombre + '</span><span>' + String(T.kg).replace('.', ',') + ' kg</span><span class="' + (ai > 0 ? 'v' : '') + '">' + (ai === 0 ? 'aire normal' : (ai > 0 ? '−' : '+') + String(Math.abs(ai)).replace('.', ',') + ' % aire') + '</span></div><span class="pr">' + PRO + '</span></div>'; } rej.appendChild(d);
      const elegir = () => { try { localStorage.setItem('simulador-bici-' + usuario(), k); } catch (e) {} rej.querySelectorAll('.bc').forEach(x => x.classList.toggle('sel', x.dataset.k === k)); setTimeout(cerrar, 600); };
      d.onclick = elegir; d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } }; }
    enfocar(rej.querySelector('.bc.sel') || rej.firstChild);
    fotosBicis(); }
  /* fotos, una a una, sin parar el resto; si se cierra a medias, al volver a abrir sigue con las que faltan */
  let haciendoBicis = false;
  async function fotosBicis() { if (haciendoBicis) return; haciendoBicis = true; const C = CI(); try { await C.cargarBici();
    const W = 360, H = 240, R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = THREE.SRGBColorSpace;
    const esc = new THREE.Scene(); esc.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.5)); const sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.position.set(4, 6, 3); esc.add(sol);
    for (const ph0 of [...rej.querySelectorAll('.bc .ph')]) { if (!abierto()) break; const k = ph0.closest('.bc').dataset.k; try { const K = Object.assign({}, C.coloresUsuario(), { bici: k }), g = await C.conCanyon(C.hacerCiclista(K), K);
        const bici = g.userData.biciEnv || g.children[g.children.length - 1]; for (const ch of g.children) ch.visible = ch === bici || !!ch.userData.extraBici;   /* solo la bici (y sus bidones), sin ciclista */
        esc.add(g); g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(bici), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), dist = Math.max(sz.z, sz.y * 1.5) * 2.05; const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 50); cam.position.set(c.x + dist, c.y + 0.12, c.z + 0.05); cam.lookAt(c.x, c.y, c.z);
        R.render(esc, cam); esc.remove(g); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R.domElement, 0, 0); const ph = rej.querySelector('[data-k="' + k + '"] .ph'); if (ph) ph.replaceWith(cv);
      } catch (e) { log('garaje: ' + k + ': ' + e.message); } await new Promise(r => setTimeout(r, 0)); }
    R.dispose(); } finally { haciendoBicis = false; } }

  function pestana(t) { G.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === t)); const r = t === 'r'; rej.style.display = r ? 'none' : ''; rr.style.display = r ? '' : 'none';
    if (r && !fotosRopa) { fotosRopa = true; fotosDeRopa(rr); } enfocar(rejVisible().querySelector('.bc.sel') || rejVisible().querySelector('.bc')); }

  function elegirRopa(k) { try { localStorage.setItem('simulador-ropa-' + usuario(), k); } catch (e) {} if (rr) rr.querySelectorAll('.bc').forEach(x => x.classList.toggle('sel', x.dataset.k === k)); }
  function montarTarjetasRopa(rr) { const C = CI(), actual = C.ropaDe(usuario()), hex = n => '#' + n.toString(16).padStart(6, '0');
    for (const k of Object.keys(C.ROPA)) { const d = document.createElement('div'); d.className = 'bc' + (k === actual ? ' sel' : ''); d.tabIndex = 0; d.dataset.k = k; d.innerHTML = '<span class="ok">✓ Elegida</span><div class="ph"></div><div class="nm">' + C.ROPA[k].nombre + '</div>'; rr.appendChild(d);
      if (k === 'gusto') { const c = C.ropaGusto(usuario()), w = document.createElement('div'); w.className = 'gusto'; w.innerHTML = ['maillot', 'franja', 'culotte'].map(q => '<label>' + q + ' <input type="color" data-q="' + q + '" value="' + hex(c[q]) + '"></label>').join('');
        w.onclick = e => e.stopPropagation(); w.querySelectorAll('input').forEach(inp => inp.oninput = () => { const n = C.ropaGusto(usuario()); n[inp.dataset.q] = parseInt(inp.value.slice(1), 16); try { localStorage.setItem('simulador-ropa-color-' + usuario(), JSON.stringify(n)); } catch (e) {} clearTimeout(w._t); w._t = setTimeout(() => { elegirRopa('gusto'); fotoRopa(rr, 'gusto'); }, 350); }); d.appendChild(w); }
      const elegir = () => elegirRopa(k); d.onclick = elegir; d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } }; } }
  let haciendoRopa = false;
  async function fotosDeRopa(rr) { if (haciendoRopa) return; haciendoRopa = true; try { await CI().cargarBici(); for (const ph of [...rr.querySelectorAll('.bc .ph')]) { if (!abierto()) break; await fotoRopa(rr, ph.closest('.bc').dataset.k); await new Promise(r => setTimeout(r, 0)); } } finally { haciendoRopa = false; } }
  async function fotoRopa(rr, k) { const C = CI(), W = 360, H = 240; if (!RENDER_ROPA) { const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = THREE.SRGBColorSpace; const esc = new THREE.Scene(); esc.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.5)); const sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.position.set(4, 6, 3); esc.add(sol); RENDER_ROPA = { R, esc }; }
    const { R, esc } = RENDER_ROPA; try { const U_ = C.U ? C.U() : {}, K = Object.assign({}, C.COLORES_CICLISTA, U_.colores || {}, C.coloresRopa(usuario(), k)), g = await C.conCanyon(C.hacerCiclista(K), K); esc.add(g); g.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), dist = Math.max(sz.z, sz.y * 1.5) * 1.15; const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 50); cam.position.set(c.x + dist * 0.85, c.y + 0.3, c.z + dist * 0.5); cam.lookAt(c.x, c.y + 0.2, c.z);
      R.render(esc, cam); esc.remove(g); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R.domElement, 0, 0); const ph = rr.querySelector('[data-k="' + k + '"] .ph, [data-k="' + k + '"] canvas'); if (ph) ph.replaceWith(cv); } catch (e) { log('garaje ropa: ' + k + ': ' + e.message); } }

  /* moverse por la rejilla con flechas o con la cruceta del Play */
  function mover(dir) { const R_ = rejVisible(), L = [...R_.querySelectorAll('.bc')]; if (!L.length) return; const f = L.includes(document.activeElement) ? document.activeElement : L[0], a = f.getBoundingClientRect(); let mejor = null, md = 1e9;
    for (const b of L) { if (b === f) continue; const r = b.getBoundingClientRect(), dx = r.left - a.left, dy = r.top - a.top;
      const ok = dir === 'der' ? dx > 4 && Math.abs(dy) < 20 : dir === 'izq' ? dx < -4 && Math.abs(dy) < 20 : dir === 'ab' ? dy > 6 : dy < -6; if (!ok) continue;
      const d = dir === 'der' || dir === 'izq' ? Math.abs(dx) : Math.abs(dy) * 3 + Math.abs(dx); if (d < md) { md = d; mejor = b; } }
    if (mejor) enfocar(mejor); else if (!L.includes(document.activeElement)) enfocar(f); }
  function mando(b) { if (!abierto()) return false;
    if (['izq', 'der', 'arr', 'ab'].includes(b)) mover(b);
    else if (b === 'B' || b === 'A') { const f = rejVisible().contains(document.activeElement) ? document.activeElement : rejVisible().querySelector('.bc.sel'); if (f && f.click) f.click(); }
    else if (b === 'Y') pestana(rr.style.display === 'none' ? 'r' : 'b');
    else if (b === 'Z') cerrar();
    return true; }
  /* el teclado, antes que la pantalla de salida que está debajo */
  addEventListener('keydown', e => { if (!abierto()) return; if (/INPUT/.test((e.target || {}).tagName || '')) return;
    const T = { ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'arr', ArrowDown: 'ab', ',': 'izq', '.': 'der', Enter: 'B', ' ': 'B', b: 'B', B: 'B', y: 'Y', Y: 'Y', z: 'Z', Z: 'Z', Escape: 'Z' }[e.key];
    e.stopImmediatePropagation(); if (T) { e.preventDefault(); mando(T); } }, true);
  /* el Play: sus botones pasan por menuMando (menus-motor.js); mientras el garaje está abierto, son del garaje */
  function engancharMando() { const m = window.menuMando; if (!m || m.__garaje) return; const nuevo = function (acc) { if (abierto()) { const b = { izq: 'izq', der: 'der', arr: 'arr', ab: 'ab', A: 'A', B: 'B', Y: 'Y', Z: 'Z' }[acc]; return b ? mando(b) : true; } return m.apply(this, arguments); }; nuevo.__garaje = true; window.menuMando = nuevo; }
  setInterval(engancharMando, 1000); engancharMando();
  /* el botón de la cabecera de «Elige tu salida» */
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-garaje]'); if (!b) return; e.preventDefault(); e.stopPropagation(); b.blur(); abrir(); }, true);
  window.GARAJE = { abrir, cerrar, abierto, mando };
})();
