/* 29-dic-2026: nieve encima de tejados, azoteas, aleros y copas (y las carreteras de muy lejos, suavizadas) de los árboles en invierno, a partir de los 1.500 m (igual que el suelo). Se nota por la cara de cada pieza que mira al cielo; no añade geometría.
   NIEVE_TEJADOS_OFF = true antes de cargar lo quita. */
window.NIEVE_TEJADOS = (function () { if (window.NIEVE_TEJADOS_OFF || !window.THREE) return null; const K = THREE.ShaderChunk, E = { error: null };
  K.fog_pars_vertex += '\n#if defined(NIEVE_TEJ) || defined(NIEVE_ARB) || defined(NIEVE_VIA)\n varying float vNevH;\n#endif\n';
  K.fog_vertex += '\n#if defined(NIEVE_TEJ) || defined(NIEVE_ARB) || defined(NIEVE_VIA)\n { vec4 nvP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n nvP = instanceMatrix * nvP;\n#endif\n vNevH = (modelMatrix * nvP).y; }\n#endif\n';
  K.fog_pars_fragment += '\n#if defined(NIEVE_TEJ) || defined(NIEVE_ARB) || defined(NIEVE_VIA)\n varying float vNevH;\n#endif\n';
  K.alphatest_fragment += `
#ifdef NIEVE_TEJ
 { vec3 nvN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(nvN, vViewPosition) < 0.) nvN = -nvN; float nvU = dot(nvN, normalize(viewMatrix[1].xyz)); float nvL = dot(diffuseColor.rgb, vec3(.333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .96, 1.02) * (.86 + .25 * min(1., nvL * 2.)), smoothstep(.38, .62, nvU) * smoothstep(1480., 1600., vNevH) * .96); }
#endif
#ifdef NIEVE_ARB
 { float nvL = dot(diffuseColor.rgb, vec3(.333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .94, 1.), smoothstep(.03, .2, nvL) * smoothstep(1480., 1620., vNevH) * .58); }
#endif
#ifdef NIEVE_VIA
 { float nvD = length(vViewPosition); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.42, 1.46, 1.56) * float(NIEVE_VIA), smoothstep(500., 2000., nvD) * smoothstep(1480., 1600., vNevH) * .9); }
#endif
`;
  K.normal_fragment_maps += '\n#ifdef NIEVE_VIA\n if (vNevH > 1480.) normal = normalize(mix(normal, normalize(viewMatrix[1].xyz), smoothstep(500., 2000., length(vViewPosition))));\n#endif\n';
  const SI = /pueblo-(casas|tejados|fachadas|muro)|ligero-|relleno-(vestido|azotea)|tejado|chimenea|jardin|chalet/i, vis = new WeakSet();
  const invierno = () => { try { return JSON.parse(localStorage.getItem('motor-portada') || '{}').epoca === 'invierno'; } catch (e) { return false; } };
  const pon = (m, d) => { if (!m || vis.has(m)) return; vis.add(m); if (!m.isMeshLambertMaterial && !(d === 'NIEVE_ARB' && m.isMeshBasicMaterial)) return; if (m.transparent && d === 'NIEVE_TEJ') return; m.defines = Object.assign({}, m.defines, { [d]: d === 'NIEVE_VIA' ? (C5.luz || 1).toFixed(3) : 1 }); m.needsUpdate = true; E[d] = (E[d] || 0) + 1; };
  const mira = (o, arb, mon) => { if (o.name === 'arboles') arb = true; if (/^monumento /.test(o.name || '')) mon = true; if (o.isMesh) { if (arb) for (const m of [].concat(o.material)) pon(m, 'NIEVE_ARB'); else if (!mon && !SI.test(o.name || '')) { for (const m of [].concat(o.material)) if (m && m.polygonOffset && m.polygonOffsetFactor < 0 && m.map && m.isMeshLambertMaterial) pon(m, 'NIEVE_VIA'); } else if (mon || SI.test(o.name || '')) for (const m of [].concat(o.material)) pon(m, 'NIEVE_TEJ'); } for (const h of o.children) mira(h, arb, mon); };
  setInterval(() => { try { if (!window.C5 || !C5.listo || !C5.dondeC5 || !window.v3 || !v3.escena || C5.SIN_NIEVE || !invierno()) return; const [x, y] = C5.dondeC5, z = C5.alturaMem ? C5.alturaMem(x, y) : null; if (z == null || z < 1250) return; mira(v3.escena, false, false); } catch (e) { E.error = String(e).slice(0, 200); } }, 2500);
  return E; })();
