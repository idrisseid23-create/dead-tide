// Materials for people: skin with light bleeding under it and a film of water on top, eyes, wet hair, soaked cloth, oilskin.
// Shared by everyone. Colour per point comes from the model (rgb = tint, a = shade in creases).
export function createHumanMaterials(ctx) {
  const { THREE, assets } = ctx, U = { uWet: { value: 1 } }, small = ctx.quality?.name === 'low';
  const tex = (n, srgb, repeat = true) => { const t = assets.texture(n, { srgb, repeat }); if (small && !t.userData.shrunk) { t.userData.shrunk = true; shrink(t); } return t; };
  // phones and weak machines: half-size pictures, a quarter of the memory
  function shrink(t) { let tries = 0; const go = () => { const im = t.image; if (!im) { if (tries++ < 200) setTimeout(go, 150); return; } const w = im.width >> 1, h = im.height >> 1; if (w < 256 || typeof document === 'undefined') return; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); t.dispose(); t.image = c; t.needsUpdate = true; }; go(); }
  // kind: what the light does. bleed = how far light wraps round (r,g,b); film = strength of the water shine
  function patch(m, { bleed = [0, 0, 0], through = [0, 0, 0], film = 0, filmRough = .16, dark = .25, thin = false, wetRough = .72, cap = 12, clear = false, velvet = 0, top = 1.6, hold = 0, key }) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uWet = U.uWet; const v3 = (a) => `vec3(${a.map(x => x.toFixed(3)).join(',')})`;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uWet; float hShade = 1., hThin = 0., hFilm = 0.; vec3 hSmooth = vec3(0.);`)
        .replace('#include <color_fragment>', `#if defined( USE_COLOR_ALPHA )
          vec4 hCol = clamp( vColor, 0., 1. ); diffuseColor.rgb *= hCol.rgb; hShade = hCol.a; // clamped: on hair-thin triangles multisampling reads past the edge
          #endif
          diffuseColor.rgb *= mix(.30, 1., hShade) * (1. - ${dark.toFixed(3)} * uWet);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          ${thin ? 'hThin = texture2D( roughnessMap, vRoughnessMapUv ).b;' : ''}
          hFilm = ${film.toFixed(3)} * uWet * (1. - smoothstep(.35, .95, roughnessFactor)) * mix(.35, 1., hShade); roughnessFactor = mix(roughnessFactor, roughnessFactor * ${wetRough.toFixed(2)}, uWet);`)
        .replace('#include <opaque_fragment>', `${hold ? `{ // the coat stays yellow under the moon: blue light on yellow cloth turns to olive, and yellow is what the dead look for
            vec3 hD = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, hY = vec3( .30, .59, .11 ), hU = diffuseColor.rgb * vec3( 1.07, 1.0, .72 ); float hS = smoothstep( .02, .10, diffuseColor.r - diffuseColor.b );
            outgoingLight += ( dot( hD, hY ) * hU / max( dot( hU, hY ), .004 ) - hD ) * ${hold.toFixed(2)} * hS; }` : ''}
          { float hSum = outgoingLight.r + outgoingLight.g + outgoingLight.b; if ( ! ( hSum >= 0. && hSum < 1e4 ) ) outgoingLight = diffuseColor.rgb * .02; } outgoingLight = min( outgoingLight, vec3( ${top.toFixed(2)} ) ); // one glint must never set off the bloom
          ${clear ? 'float hE = pow( 1. - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 1.6 ); diffuseColor.a *= mix( .34, .96, hE ) * mix( 1., .7, hShade ); outgoingLight += vec3( .012, .020, .022 ) * hE;' : ''}
          ${velvet ? `outgoingLight += diffuseColor.rgb * ${velvet.toFixed(2)} * pow( 1. - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 2.5 ) * ( .02 + reflectedLight.directDiffuse / max( diffuseColor.rgb, vec3( .004 ) ) );` : ''}
          #include <opaque_fragment>`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nhSmooth = normal;')
        .replace('#include <lights_physical_pars_fragment>', (THREE.ShaderChunk.lights_physical_pars_fragment)
          .replace('vec3 irradiance = dotNL * directLight.color;', `
            float hN = dot( geometryNormal, directLight.direction ); vec3 hW = ${v3(bleed)};
            vec3 irradiance = clamp( ( vec3(hN) + hW ) / ( 1. + hW ), 0., 1. ) * mix( .45, 1., hShade ) * directLight.color; irradiance += directLight.color * ${v3(through)} * hThin * pow( saturate( .35 - hN * .65 ), 2. );`)
          .replace('reflectedLight.directSpecular += ', `if ( hFilm > 0. ) { vec3 hH = normalize( directLight.direction + geometryViewDir ); vec3 hM = normalize( mix( geometryNormal, hSmooth, .55 ) ); float nh = saturate( dot( hM, hH ) ), a2 = ${(filmRough ** 4).toFixed(7)}, d = nh * nh * ( a2 - 1. ) + 1.; float fr = min( .02 + .98 * pow( 1. - saturate( dot( geometryViewDir, hH ) ), 5. ), .16 ); reflectedLight.directSpecular += directLight.color * saturate( dot( hM, directLight.direction ) ) * hFilm * fr * min( a2 / ( 3.14159 * d * d ), ${cap.toFixed(1)} ) * .25 * smoothstep( 0., .3, dot( geometryNormal, geometryViewDir ) ); }
            reflectedLight.directSpecular += `)
          .replace('irradiance * specularBRDF', 'dotNL * mix( .4, 1., hShade ) * directLight.color * specularBRDF')); // shine uses the true angle, not the softened one
    };
    m.customProgramCacheKey = () => 'human-' + key; return m;
  }
  const std = (o) => new THREE.MeshStandardMaterial({ metalness: 0, vertexColors: true, ...o }), ns = (x) => new THREE.Vector2(x, x), M = {};
  const skin = (name, col, nrm, o, n = 1) => M[name] = patch(std({ name: 'skin', map: tex(col, true, false), normalMap: tex(nrm, false, false), normalScale: ns(n), roughnessMap: tex('skin_orm', false, false), aoMap: tex('skin_orm', false, false), roughness: 1 }), { thin: true, ...o });
  const dead = { bleed: [.14, .16, .17], through: [.15, .15, .15], film: .85, dark: .16, key: 'skin-d' }, live = { bleed: [.42, .17, .10], through: [.9, .22, .12], film: .25, dark: .08, key: 'skin-l' };
  const cool = (m) => { m.color.setRGB(.80, .95, 1.10); return m; }; // cold, wet, tired: less orange
  const get = { // made on first use, so only the textures that are needed get loaded
    dead: () => skin('dead', 'skin_dead_col', 'skin_dead_nrm', dead), dead_old: () => skin('dead_old', 'skin_dead_col', 'skin_old_nrm', dead, 1.1), dead_glove: () => skin('dead_glove', 'skin_dead_col', 'skin_glove_nrm', dead, 1.25), pale: () => { const m = skin('pale', 'skin_live_col', 'skin_live_nrm', { ...live, key: 'skin-p', bleed: [.26, .20, .18], through: [.5, .26, .2], film: .4 }); m.color.setRGB(1.15, 1.6, 1.95); return m; }, live: () => cool(skin('live', 'skin_live_col', 'skin_live_nrm', live)), live_dry: () => cool(skin('live_dry', 'skin_live_col', 'skin_live_nrm', { ...live, key: 'skin-dry', film: .03, bleed: [.34, .17, .12] })), live_old: () => cool(skin('live_old', 'skin_live_col', 'skin_old_nrm', live, 1.15)),
    eye: () => patch(std({ name: 'eye', map: tex('eye_col', true, false), roughness: .22 }), { film: 2.2, filmRough: .20, dark: 0, cap: 26, top: 1.8, bleed: [.15, .15, .15], key: 'eye' }),
    hair: () => patch(std({ name: 'hair', map: tex('hair_col', true), normalMap: tex('hair_nrm'), normalScale: ns(.7), roughness: .44, side: THREE.DoubleSide }), { film: .8, filmRough: .38, dark: .2, cap: 3, top: .7, key: 'hair' }),
    cloth: () => patch(std({ name: 'cloth', map: tex('cloth_col', true), normalMap: tex('cloth_nrm'), normalScale: ns(1.35), roughnessMap: tex('cloth_orm'), aoMap: tex('cloth_orm'), roughness: 1, side: THREE.DoubleSide }), { film: .22, filmRough: .46, dark: .30, wetRough: .93, bleed: [.06, .06, .06], key: 'cloth' }),
    cloth_s: () => { const t = tex('stripe_col', true); t.channel = 1; return patch(std({ name: 'cloth', map: t, normalMap: tex('cloth_nrm'), normalScale: ns(1.35), roughnessMap: tex('cloth_orm'), aoMap: tex('cloth_orm'), roughness: 1, side: THREE.DoubleSide }), { film: .22, filmRough: .46, dark: .30, wetRough: .93, bleed: [.06, .06, .06], key: 'cloth' }); },
    cloth_dry: () => patch(std({ name: 'cloth', map: tex('cloth_col', true), normalMap: tex('cloth_nrm'), normalScale: ns(.22), roughness: 1, side: THREE.DoubleSide }), { film: 0, dark: 0, wetRough: 1, velvet: .35, bleed: [.05, .05, .05], key: 'cloth-dry' }), // the Passenger has never been in the water
    hair_dry: () => patch(std({ name: 'hair', map: tex('hair_col', true), normalMap: tex('hair_nrm'), normalScale: ns(.5), roughness: .62, side: THREE.DoubleSide }), { film: .05, filmRough: .5, dark: 0, cap: 2, top: .5, key: 'hair-dry' }),
    oilskin: () => patch(std({ name: 'oilskin', map: tex('oilskin_col', true), normalMap: tex('oilskin_nrm'), roughnessMap: tex('oilskin_orm'), aoMap: tex('oilskin_orm'), roughness: 1, side: THREE.DoubleSide }), { film: 1.1, filmRough: .24, dark: .12, bleed: [.05, .05, .03], hold: .8, key: 'oil' }),
    fur: () => patch(std({ name: 'fur', map: tex('hair_col', true), normalMap: tex('hair_nrm'), normalScale: ns(.9), roughness: .80, side: THREE.DoubleSide }), { film: .05, filmRough: .5, dark: .1, cap: 2, top: .5, wetRough: .9, velvet: 1.6, bleed: [.25, .25, .25], key: 'fur' }),
    shell: () => patch(std({ name: 'shell', normalMap: tex('oilskin_nrm'), normalScale: ns(1.3), roughnessMap: tex('oilskin_orm'), roughness: 1.6 }), { film: .30, filmRough: .36, dark: .1, cap: 4, key: 'shell' }),
    metal: () => patch(std({ name: 'metal', normalMap: tex('oilskin_nrm'), normalScale: ns(.5), roughnessMap: tex('oilskin_orm'), roughness: 1.25, metalness: .72 }), { film: .5, filmRough: .3, dark: .05, key: 'metal' }),
    glass: () => patch(std({ name: 'glass', roughness: .12, transparent: true, depthWrite: false }), { film: 2.5, filmRough: .18, dark: 0, clear: true, key: 'glass' }),
    jelly: () => { const m = patch(std({ name: 'skin', map: tex('skin_dead_col', true, false), normalMap: tex('skin_dead_nrm', false, false), normalScale: ns(.6), roughness: .22, transparent: true, depthWrite: true }), { film: 1.6, filmRough: .22, dark: 0, bleed: [.5, .6, .6], clear: true, key: 'jelly' }); m.color.setRGB(2.1, 2.2, 2.2); return m; },
    jelly_depth: () => new THREE.MeshBasicMaterial({ name: 'skin', colorWrite: false, transparent: true }), // drawn first, so only the nearest clear surface shows and nothing tears where limbs overlap
    far: () => patch(std({ name: 'far', roughness: .78 }), { film: .16, filmRough: .45, dark: .12, bleed: [.08, .12, .12], key: 'far' }),
  };
  return { uniforms: U, get(name) { if (M[name]) return M[name]; const m = (get[name] || get.cloth)(); M[name] = m; return m; }, all: M };
}
