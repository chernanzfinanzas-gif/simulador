/* 6-dic (Carlos: «lo de que conecte el rodillo no podemos cogerlo de la app anterior? Habrá que hacer ajustes de botones zwift play, kickr bike y duplicar en teclado»).
   Conexión Bluetooth de la app vieja (index limpia v399), sin el resto de la app: misma forma de hablar con los aparatos, medida allí con ellos.
   · Kickr Bike (FTMS 0x1826): lee vatios, cadencia y velocidad (0x2AD2); manda la pendiente (0x2AD9, orden 0x11) o vatios fijos (0x05);
     sus botones (servicio a026ee0d…: arriba, abajo, internos, levas, frenos) y la marcha.
   · Zwift Play izquierdo y derecho (fc82 / 00000001-19ca…): saludo «RideOn», mensajes protobuf; flechas, A B Y Z, laterales, encendidos y frenos graduales.
   · Pulsómetro (0x180D).
   · Reconexión sola a los aparatos de la última vez (Chrome: navigator.bluetooth.getDevices), y reintento si un mando se duerme.
   Lo que hace cada botón NO está aquí: APARATOS.alPulsar(accion, pulsado, origen) lo decide el simulador; las acciones son:
     bici: 'pausa' (arriba izq.), 'saltar' (arriba dcha.), 'abajoI', 'abajoD', 'dif+' / 'dif-' (internos), 'mas' / 'menos' (levas), 'frenoI' / 'frenoD'
     play: 'izq' 'der' 'arr' 'ab' 'A' 'B' 'Y' 'Z' 'latI' 'latD' 'encI' 'encD', y APARATOS.pala.I / .D (frenos del Play, 0…1) */
window.APARATOS = (function () {
  const S = { FTMS: 0x1826, CPS: 0x1818, HR: 0x180D, DIS: 0x180A }, C = { BIKE_DATA: 0x2AD2, FTMS_CP: 0x2AD9, HR_MEAS: 0x2A37 };
  const BOT_SVC = 'a026ee0d-0a7d-4ab3-97fa-f1500f9feb8b', BOT_CHR = 'a026e03c-0a7d-4ab3-97fa-f1500f9feb8b', MARCHA_CHR = 'a026e03a-0a7d-4ab3-97fa-f1500f9feb8b';
  const BICI = { '0004': 'mas', '1000': 'mas', '0002': 'menos', '0800': 'menos', '0200': 'pausa', '0001': 'saltar', '0008': 'dif+', '2000': 'dif-', '8000': 'abajoI', '0400': 'abajoD' }, FRENOS = { '0100': 'frenoI', '4000': 'frenoD' };
  const ZW_SVC2 = '0000fc82-0000-1000-8000-00805f9b34fb', ZW_SVC = '00000001-19ca-4651-86e5-fa29dcdd09d1', ZW_ASYNC = '00000002-19ca-4651-86e5-fa29dcdd09d1', ZW_RX = '00000003-19ca-4651-86e5-fa29dcdd09d1', ZW_TX = '00000004-19ca-4651-86e5-fa29dcdd09d1';
  const MAPA_PLAY = { I: { izq: 1, arr: 2, der: 4, ab: 8, latI: 256, encI: 2048 }, D: { A: 16, B: 32, Y: 64, Z: 128, latD: 4096, encD: 32768, izq: 1, arr: 2, der: 4, ab: 8, latI: 256, encI: 2048 } };
  const A = { vivo: { w: 0, c: 0, v: 0, hr: 0, tW: 0, tP: 0 }, pala: { I: 0, D: 0 }, estado: { bici: 'sin conectar', playI: 'sin conectar', playD: 'sin conectar', pulso: 'sin conectar' }, marcha: null,
    alPulsar: () => {}, alEstado: () => {}, log: (t) => { (A.registro = A.registro || []).push(new Date().toLocaleTimeString() + ' ' + t); if (A.registro.length > 200) A.registro.shift(); } };
  const estado = (k, t) => { A.estado[k] = t; try { A.alEstado(k, t); } catch (e) {} };
  /* 9-dic (Carlos: «los aparatos conectados no dan el estado de la batería»): servicio estándar de batería, como el viejo (v210); se lee al conectar, se escucha si avisa y el latido la refresca */
  A.bateria = {};
  async function leerBateria(srv, k, nombre) { try { const c = await (await srv.getPrimaryService('battery_service')).getCharacteristic('battery_level');
      const pon = v => { if (A.bateria[k] === v) return; A.bateria[k] = v; estado(k, A.estado[k]); if (v < 15) A.log('🔋 ' + nombre + ': batería al ' + v + ' %. Cárgalo pronto.'); };
      pon((await c.readValue()).getUint8(0)); try { await c.startNotifications(); c.addEventListener('characteristicvaluechanged', e => pon(e.target.value.getUint8(0))); } catch (e) {}
      return pon; } catch (e) { A.log(nombre + ': no da la batería (' + (e.message || e.name) + ')'); return null; } }
  let control = null, cola = Promise.resolve(); const ULT = {};
  function enviar(bytes, que) { if (!control) return Promise.resolve(); cola = cola.then(() => control.writeValueWithResponse(new Uint8Array(bytes))).then(() => { if (que) A.log('Bici ← ' + que); }).catch(e => A.log('No se pudo mandar a la bici (' + (que || '') + '): ' + e.message)); return cola; }
  function leerBikeData(dv) { const v = A.vivo; let o = 0; const f = dv.getUint16(o, true); o += 2;
    if (!(f & 0x0001)) { v.v = dv.getUint16(o, true) / 100; o += 2; } if (f & 0x0002) o += 2; if (f & 0x0004) { v.c = Math.round(dv.getUint16(o, true) / 2); o += 2; } if (f & 0x0008) o += 2; if (f & 0x0010) o += 3; if (f & 0x0020) o += 2;
    if (f & 0x0040) { v.w = Math.max(0, dv.getInt16(o, true)); o += 2; v.tW = Date.now(); } }
  const recordar = (papel, dev) => { try { if (dev && dev.id) localStorage.setItem('simulador-aparato-' + papel, dev.id); } catch (e) {} };
  const pulsar = (accion, pulsado, origen) => { try { A.alPulsar(accion, pulsado, origen); } catch (e) { A.log('Botón ' + accion + ': ' + e.message); } };
  function botonBici(dv) { const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength); if (b.length !== 3) return; const pref = Array.from(b.slice(0, 2)).map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase(), pulsado = (b[2] & 0x80) !== 0;
    const acc = FRENOS[pref] || BICI[pref]; if (!acc) { if (pulsado) A.log('Bici: botón sin asignar ' + pref); return; } if (pulsado) A.log('Botón bici → ' + acc); pulsar(acc, pulsado, 'bici'); }
  function leerMarcha(dv) { const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength); if (b.length < 6 || (b[0] !== 0x01 && b[0] !== 0x07)) return; A.marcha = { plato: b[2], pinon: b[3], n: b[5], t: Date.now() }; }
  async function conectarBici(previo) { try { estado('bici', previo ? 'reconectando…' : 'buscando…');
      const dev = previo || await navigator.bluetooth.requestDevice({ filters: [{ services: [S.FTMS] }, { namePrefix: 'KICKR' }], optionalServices: [S.FTMS, S.CPS, S.DIS, BOT_SVC, 0x181C, 'battery_service'] }); recordar('bici', dev);
      if (!dev._oye) { dev._oye = true; dev.addEventListener('gattserverdisconnected', async () => { control = null; delete A.bateria.bici; estado('bici', 'se desconectó'); A.log('La bici se ha desconectado.');
        /* 22-dic: si se cae, se vuelve a conectar sola (como ya hacían los Play) */ if (dev._reco) return; dev._reco = true;
        for (let n = 0; n < 400; n++) { await new Promise(r => setTimeout(r, 3000)); if (control || dev.gatt.connected) break; try { await conectarBici(dev); break; } catch (e) { estado('bici', 'esperando que se encienda…'); } } dev._reco = false; }); }
      const srv = await dev.gatt.connect(), ftms = await srv.getPrimaryService(S.FTMS), datos = await ftms.getCharacteristic(C.BIKE_DATA);
      await datos.startNotifications(); datos.addEventListener('characteristicvaluechanged', e => leerBikeData(e.target.value));
      control = await ftms.getCharacteristic(C.FTMS_CP); await control.startNotifications();
      control.addEventListener('characteristicvaluechanged', e => { const b = new Uint8Array(e.target.value.buffer); if (b[0] === 0x80 && b[2] !== 1) A.log('La bici no aceptó la orden ' + b[1] + ' (código ' + b[2] + ')'); });
      await enviar([0x00], 'pedir el control');
      try { const sv = await srv.getPrimaryService(BOT_SVC), bc = await sv.getCharacteristic(BOT_CHR); await bc.startNotifications(); bc.addEventListener('characteristicvaluechanged', e => botonBici(e.target.value));
        try { const mc = await sv.getCharacteristic(MARCHA_CHR); await mc.startNotifications(); mc.addEventListener('characteristicvaluechanged', e => leerMarcha(e.target.value)); } catch (e) {} } catch (e) { A.log('Sin botones de la bici: ' + e.message); }
      estado('bici', dev.name || 'bici'); leerBateria(srv, 'bici', 'Bici'); A.log('Bici conectada.'); A.ultPend = null; return true;
    } catch (e) { if (previo) throw e; estado('bici', e.name === 'NotFoundError' ? 'cancelado' : 'error: ' + e.message); A.log('Bici: ' + e.message); return false; } }
  function protobuf(bytes) { const out = {}; let i = 0; const varint = () => { let r = 0, m = 1, b; do { b = bytes[i++]; r += (b & 0x7f) * m; m *= 128; } while (b & 0x80 && i < bytes.length); return r; };
    while (i < bytes.length) { const tag = varint(), f = Math.floor(tag / 8), wt = tag & 7; let v; if (wt === 0) v = varint(); else if (wt === 2) { const n = varint(); v = bytes.slice(i, i + n); i += n; } else if (wt === 5) { i += 4; continue; } else if (wt === 1) { i += 8; continue; } else break; (out[f] = out[f] || []).push(v); } return out; }
  async function conectarPlay(L, recordado) { const id = 'play' + L; try { estado(id, recordado ? 'reconectando…' : 'elige el que acaba en ' + (L === 'I' ? '9C' : 'FB'));
      const dev = recordado || await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'Zwift Play' }], optionalServices: [ZW_SVC2, ZW_SVC, 'battery_service'] }); recordar(id, dev);
      const srv = await dev.gatt.connect(); let svc = null; for (const u of [ZW_SVC2, ZW_SVC]) { try { svc = await srv.getPrimaryService(u); break; } catch (e) {} } if (!svc) throw new Error('el mando no muestra su servicio');
      const previo = { mapa: 0x3ffff };
      const alRecibir = ev => { const b = new Uint8Array(ev.target.value.buffer); if (b[0] !== 35) return; const p = protobuf(b.slice(1)); if (!p[1]) return;
        if (p[3]) { let mx = 0; const e = p[3].length > 1 ? p[3][1] : p[3][0]; if (e instanceof Uint8Array) { const q = protobuf(e); if (q[2]) mx = q[2][0]; } const v = Math.min(1, mx / 200); A.pala[L] = v < 0.12 ? 0 : v; }   /* el freno propio es el 2.º valor (medido el 22-nov) */
        const mapa = p[1][0] >>> 0;
        for (const [acc, bit] of Object.entries(MAPA_PLAY[L])) { const antes = (previo.mapa & bit) === 0, ahora = (mapa & bit) === 0;   /* 0 = pulsado */
          if (antes !== ahora) { if (ahora) { const tq = performance.now(); if (tq - (ULT[acc] || -1e9) < 120) continue; ULT[acc] = tq; dev._ultBoton = Date.now(); A.log('Botón Play ' + L + ' → ' + acc); } pulsar(acc, ahora, 'play'); } }   /* si llega por los dos mandos, cuenta una vez */
        previo.mapa = mapa; };
      const asy = await svc.getCharacteristic(ZW_ASYNC), tx = await svc.getCharacteristic(ZW_TX), rx = await svc.getCharacteristic(ZW_RX);
      await asy.startNotifications(); asy.addEventListener('characteristicvaluechanged', alRecibir); await tx.startNotifications(); tx.addEventListener('characteristicvaluechanged', alRecibir);
      await rx.writeValueWithoutResponse(new Uint8Array([0x52, 0x69, 0x64, 0x65, 0x4f, 0x6e]));   /* «RideOn» */
      if (!dev._oyePlay) { dev._oyePlay = true; dev.addEventListener('gattserverdisconnected', async () => { delete A.bateria[id]; estado(id, 'apagado · pulsa un botón del mando'); if (dev._reco) return; dev._reco = true;
          for (let n = 0; n < 400; n++) { await new Promise(r => setTimeout(r, 3000)); if (dev.gatt.connected) break; try { await conectarPlay(L, dev); break; } catch (e) { estado(id, 'esperando que despierte…'); } } dev._reco = false; }); }
      estado(id, 'conectado'); const ponB = await leerBateria(srv, id, 'Play ' + (L === 'I' ? 'izquierdo' : 'derecho'));
      clearInterval(dev._latido); dev._latido = setInterval(async () => { if (!dev.gatt.connected) return; try { const b = await (await (await srv.getPrimaryService('battery_service')).getCharacteristic('battery_level')).readValue(); if (ponB) ponB(b.getUint8(0)); } catch (e) {} }, 20000);   /* latido para que no se duerma; de paso, la batería */
      return true;
    } catch (e) { if (recordado) throw e; estado(id, e.name === 'NotFoundError' ? 'cancelado' : 'error: ' + e.message); A.log('Play ' + L + ': ' + e.message); return false; } }
  async function conectarPulso(previo) { try { estado('pulso', previo ? 'reconectando…' : 'buscando…');
      const dev = previo || await navigator.bluetooth.requestDevice({ filters: [{ services: [S.HR] }], optionalServices: ['battery_service', 'fb005c80-02e7-f387-1cad-8acd2d8df0c8'] }); recordar('pulso', dev); A.pulsoDev = dev;   /* 9-dic: y el ECG (ecg-motor.js) */
      if (!dev._oye) { dev._oye = true; dev.addEventListener('gattserverdisconnected', () => { delete A.bateria.pulso; estado('pulso', 'se desconectó'); }); }
      const s = await dev.gatt.connect(), hr = await (await s.getPrimaryService(S.HR)).getCharacteristic(C.HR_MEAS); await hr.startNotifications();
      hr.addEventListener('characteristicvaluechanged', e => { const dv = e.target.value, f = dv.getUint8(0); A.vivo.hr = (f & 1) ? dv.getUint16(1, true) : dv.getUint8(1); A.vivo.tP = Date.now(); });
      estado('pulso', dev.name || 'pulso'); leerBateria(s, 'pulso', 'Pulsómetro'); return true;
    } catch (e) { if (previo) throw e; estado('pulso', e.name === 'NotFoundError' ? 'cancelado' : 'error: ' + e.message); return false; } }
  async function reconectar() { if (!navigator.bluetooth || !navigator.bluetooth.getDevices) return; let devs = []; try { devs = await navigator.bluetooth.getDevices(); } catch (e) { return; }
    for (const [papel, fn] of [['bici', d => conectarBici(d)], ['pulso', d => conectarPulso(d)], ['playI', d => conectarPlay('I', d)], ['playD', d => conectarPlay('D', d)]]) {
      let id = null; try { id = localStorage.getItem('simulador-aparato-' + papel); } catch (e) {} const dev = id && devs.find(d => d.id === id); if (!dev) continue;
      (async () => { for (let i = 1; i <= 400; i++) { if (i > 1 && (dev.gatt.connected || dev._reco || (papel === 'bici' && control))) return; /* 22-dic: insiste media hora (antes, 2 minutos) */ try { await fn(dev); return; } catch (e) { estado(papel, 'esperando que se encienda…'); await new Promise(r => setTimeout(r, 5000)); } } estado(papel, 'sin conectar'); })(); } }
  /* pendiente (en %) con viento 0, rodadura 0,0040 y aire 0,51 kg/m, como el viejo; o vatios fijos */
  function pendiente(g, forzar, vientoMs, cw) { if (!control) return; const gg = Math.round(Math.max(-15, Math.min(20, g)) * 100), vto = Math.round(Math.round((vientoMs || 0) * 4) / 4 * 1000), cwB = Math.max(10, Math.min(255, Math.round(cw || 51)));   /* 10-dic: cw (aire) como el viejo: 51 sin rebufo, menos a rueda */   /* 9-dic: viento en mm/s (FTMS: + de cara), como el viejo */
    if (!forzar && A.ultPend != null && Math.abs(gg - A.ultPend) < 10 && vto === (A.ultViento || 0) && Math.abs(cwB - (A.ultCw || 51)) < 3 && Date.now() - A.tPend < 5000) return;
    A.ultPend = gg; A.ultViento = vto; A.ultCw = cwB; A.tPend = Date.now(); A.ergW = null; enviar([0x11, vto & 0xff, (vto >> 8) & 0xff, gg & 0xff, (gg >> 8) & 0xff, 40, cwB]); }
  function vatiosFijos(w) { if (!control) return; A.ergW = w; A.ultPend = null; enviar([0x05, w & 0xff, (w >> 8) & 0xff], 'vatios fijos ' + w + ' W'); }
  A.hay = () => !!navigator.bluetooth; A.biciLista = () => !!control; A.potenciaViva = () => Date.now() - A.vivo.tW < 3000;
  Object.assign(A, { conectarBici, conectarPlay, conectarPulso, reconectar, pendiente, vatiosFijos });
  return A;
})();
