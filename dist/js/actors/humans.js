import {
  groundHeight
} from "../core/part-XLOGB446.js";
import "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/actors/humans-mat.js
function createHumanMaterials(ctx) {
  const { THREE, assets } = ctx, U = { uWet: { value: 1 } }, small = ctx.quality?.name === "low";
  const tex = (n, srgb, repeat = true) => {
    const t = assets.texture(n, { srgb, repeat });
    if (small && !t.userData.shrunk) {
      t.userData.shrunk = true;
      shrink(t);
    }
    return t;
  };
  function shrink(t) {
    let tries = 0;
    const go = () => {
      const im = t.image;
      if (!im) {
        if (tries++ < 200) setTimeout(go, 150);
        return;
      }
      const w = im.width >> 1, h = im.height >> 1;
      if (w < 256 || typeof document === "undefined") return;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d").drawImage(im, 0, 0, w, h);
      t.dispose();
      t.image = c;
      t.needsUpdate = true;
    };
    go();
  }
  function patch(m, { bleed = [0, 0, 0], through = [0, 0, 0], film = 0, filmRough = 0.16, dark = 0.25, thin = false, wetRough = 0.72, cap = 12, clear = false, velvet = 0, top = 1.6, key }) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uWet = U.uWet;
      const v3 = (a) => `vec3(${a.map((x) => x.toFixed(3)).join(",")})`;
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        uniform float uWet; float hShade = 1., hThin = 0., hFilm = 0.; vec3 hSmooth = vec3(0.);`).replace("#include <color_fragment>", `#if defined( USE_COLOR_ALPHA )
          vec4 hCol = clamp( vColor, 0., 1. ); diffuseColor.rgb *= hCol.rgb; hShade = hCol.a; // clamped: on hair-thin triangles multisampling reads past the edge
          #endif
          diffuseColor.rgb *= mix(.30, 1., hShade) * (1. - ${dark.toFixed(3)} * uWet);`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          ${thin ? "hThin = texture2D( roughnessMap, vRoughnessMapUv ).b;" : ""}
          hFilm = ${film.toFixed(3)} * uWet * (1. - smoothstep(.35, .95, roughnessFactor)) * mix(.35, 1., hShade); roughnessFactor = mix(roughnessFactor, roughnessFactor * ${wetRough.toFixed(2)}, uWet);`).replace("#include <opaque_fragment>", `{ float hSum = outgoingLight.r + outgoingLight.g + outgoingLight.b; if ( ! ( hSum >= 0. && hSum < 1e4 ) ) outgoingLight = diffuseColor.rgb * .02; } outgoingLight = min( outgoingLight, vec3( ${top.toFixed(2)} ) ); // one glint must never set off the bloom
          ${clear ? "float hE = pow( 1. - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 1.6 ); diffuseColor.a *= mix( .34, .96, hE ) * mix( 1., .7, hShade ); outgoingLight += vec3( .012, .020, .022 ) * hE;" : ""}
          ${velvet ? `outgoingLight += diffuseColor.rgb * ${velvet.toFixed(2)} * pow( 1. - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 2.5 ) * ( .02 + reflectedLight.directDiffuse / max( diffuseColor.rgb, vec3( .004 ) ) );` : ""}
          #include <opaque_fragment>`).replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nhSmooth = normal;").replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace("vec3 irradiance = dotNL * directLight.color;", `
            float hN = dot( geometryNormal, directLight.direction ); vec3 hW = ${v3(bleed)};
            vec3 irradiance = clamp( ( vec3(hN) + hW ) / ( 1. + hW ), 0., 1. ) * mix( .45, 1., hShade ) * directLight.color; irradiance += directLight.color * ${v3(through)} * hThin * pow( saturate( .35 - hN * .65 ), 2. );`).replace("reflectedLight.directSpecular += ", `if ( hFilm > 0. ) { vec3 hH = normalize( directLight.direction + geometryViewDir ); vec3 hM = normalize( mix( geometryNormal, hSmooth, .55 ) ); float nh = saturate( dot( hM, hH ) ), a2 = ${(filmRough ** 4).toFixed(7)}, d = nh * nh * ( a2 - 1. ) + 1.; float fr = min( .02 + .98 * pow( 1. - saturate( dot( geometryViewDir, hH ) ), 5. ), .16 ); reflectedLight.directSpecular += directLight.color * saturate( dot( hM, directLight.direction ) ) * hFilm * fr * min( a2 / ( 3.14159 * d * d ), ${cap.toFixed(1)} ) * .25 * smoothstep( 0., .3, dot( geometryNormal, geometryViewDir ) ); }
            reflectedLight.directSpecular += `).replace("irradiance * specularBRDF", "dotNL * mix( .4, 1., hShade ) * directLight.color * specularBRDF"));
    };
    m.customProgramCacheKey = () => "human-" + key;
    return m;
  }
  const std = (o) => new THREE.MeshStandardMaterial({ metalness: 0, vertexColors: true, ...o }), ns = (x) => new THREE.Vector2(x, x), M = {};
  const skin = (name, col, nrm, o, n = 1) => M[name] = patch(std({ name: "skin", map: tex(col, true, false), normalMap: tex(nrm, false, false), normalScale: ns(n), roughnessMap: tex("skin_orm", false, false), aoMap: tex("skin_orm", false, false), roughness: 1 }), { thin: true, ...o });
  const dead2 = { bleed: [0.14, 0.16, 0.17], through: [0.15, 0.15, 0.15], film: 0.85, dark: 0.16, key: "skin-d" }, live = { bleed: [0.42, 0.17, 0.1], through: [0.9, 0.22, 0.12], film: 0.25, dark: 0.08, key: "skin-l" };
  const cool = (m) => {
    m.color.setRGB(0.8, 0.95, 1.1);
    return m;
  };
  const get = {
    // made on first use, so only the textures that are needed get loaded
    dead: () => skin("dead", "skin_dead_col", "skin_dead_nrm", dead2),
    dead_old: () => skin("dead_old", "skin_dead_col", "skin_old_nrm", dead2, 1.1),
    dead_glove: () => skin("dead_glove", "skin_dead_col", "skin_glove_nrm", dead2, 1.25),
    pale: () => {
      const m = skin("pale", "skin_live_col", "skin_live_nrm", { ...live, key: "skin-p", bleed: [0.26, 0.2, 0.18], through: [0.5, 0.26, 0.2], film: 0.4 });
      m.color.setRGB(1.15, 1.6, 1.95);
      return m;
    },
    live: () => cool(skin("live", "skin_live_col", "skin_live_nrm", live)),
    live_dry: () => cool(skin("live_dry", "skin_live_col", "skin_live_nrm", { ...live, key: "skin-dry", film: 0.03, bleed: [0.34, 0.17, 0.12] })),
    live_old: () => cool(skin("live_old", "skin_live_col", "skin_old_nrm", live, 1.15)),
    eye: () => patch(std({ name: "eye", map: tex("eye_col", true, false), roughness: 0.22 }), { film: 2.2, filmRough: 0.2, dark: 0, cap: 26, top: 1.8, bleed: [0.15, 0.15, 0.15], key: "eye" }),
    hair: () => patch(std({ name: "hair", map: tex("hair_col", true), normalMap: tex("hair_nrm"), normalScale: ns(0.7), roughness: 0.44, side: THREE.DoubleSide }), { film: 0.8, filmRough: 0.38, dark: 0.2, cap: 3, top: 0.7, key: "hair" }),
    cloth: () => patch(std({ name: "cloth", map: tex("cloth_col", true), normalMap: tex("cloth_nrm"), normalScale: ns(1.35), roughnessMap: tex("cloth_orm"), aoMap: tex("cloth_orm"), roughness: 1, side: THREE.DoubleSide }), { film: 0.22, filmRough: 0.46, dark: 0.3, wetRough: 0.93, bleed: [0.06, 0.06, 0.06], key: "cloth" }),
    cloth_s: () => {
      const t = tex("stripe_col", true);
      t.channel = 1;
      return patch(std({ name: "cloth", map: t, normalMap: tex("cloth_nrm"), normalScale: ns(1.35), roughnessMap: tex("cloth_orm"), aoMap: tex("cloth_orm"), roughness: 1, side: THREE.DoubleSide }), { film: 0.22, filmRough: 0.46, dark: 0.3, wetRough: 0.93, bleed: [0.06, 0.06, 0.06], key: "cloth" });
    },
    cloth_dry: () => patch(std({ name: "cloth", map: tex("cloth_col", true), normalMap: tex("cloth_nrm"), normalScale: ns(0.22), roughness: 1, side: THREE.DoubleSide }), { film: 0, dark: 0, wetRough: 1, velvet: 0.35, bleed: [0.05, 0.05, 0.05], key: "cloth-dry" }),
    // the Passenger has never been in the water
    hair_dry: () => patch(std({ name: "hair", map: tex("hair_col", true), normalMap: tex("hair_nrm"), normalScale: ns(0.5), roughness: 0.62, side: THREE.DoubleSide }), { film: 0.05, filmRough: 0.5, dark: 0, cap: 2, top: 0.5, key: "hair-dry" }),
    oilskin: () => patch(std({ name: "oilskin", map: tex("oilskin_col", true), normalMap: tex("oilskin_nrm"), roughnessMap: tex("oilskin_orm"), aoMap: tex("oilskin_orm"), roughness: 1, side: THREE.DoubleSide }), { film: 1.1, filmRough: 0.24, dark: 0.12, bleed: [0.05, 0.05, 0.03], key: "oil" }),
    fur: () => patch(std({ name: "fur", map: tex("hair_col", true), normalMap: tex("hair_nrm"), normalScale: ns(0.9), roughness: 0.8, side: THREE.DoubleSide }), { film: 0.05, filmRough: 0.5, dark: 0.1, cap: 2, top: 0.5, wetRough: 0.9, velvet: 1.6, bleed: [0.25, 0.25, 0.25], key: "fur" }),
    shell: () => patch(std({ name: "shell", normalMap: tex("oilskin_nrm"), normalScale: ns(1.3), roughnessMap: tex("oilskin_orm"), roughness: 1.6 }), { film: 0.3, filmRough: 0.36, dark: 0.1, cap: 4, key: "shell" }),
    metal: () => patch(std({ name: "metal", normalMap: tex("oilskin_nrm"), normalScale: ns(0.5), roughnessMap: tex("oilskin_orm"), roughness: 1.25, metalness: 0.72 }), { film: 0.5, filmRough: 0.3, dark: 0.05, key: "metal" }),
    glass: () => patch(std({ name: "glass", roughness: 0.12, transparent: true, depthWrite: false }), { film: 2.5, filmRough: 0.18, dark: 0, clear: true, key: "glass" }),
    jelly: () => {
      const m = patch(std({ name: "skin", map: tex("skin_dead_col", true, false), normalMap: tex("skin_dead_nrm", false, false), normalScale: ns(0.6), roughness: 0.22, transparent: true, depthWrite: true }), { film: 1.6, filmRough: 0.22, dark: 0, bleed: [0.5, 0.6, 0.6], clear: true, key: "jelly" });
      m.color.setRGB(2.1, 2.2, 2.2);
      return m;
    },
    jelly_depth: () => new THREE.MeshBasicMaterial({ name: "skin", colorWrite: false, transparent: true }),
    // drawn first, so only the nearest clear surface shows and nothing tears where limbs overlap
    far: () => patch(std({ name: "far", roughness: 0.78 }), { film: 0.16, filmRough: 0.45, dark: 0.12, bleed: [0.08, 0.12, 0.12], key: "far" })
  };
  return { uniforms: U, get(name) {
    if (M[name]) return M[name];
    const m = (get[name] || get.cloth)();
    M[name] = m;
    return m;
  }, all: M };
}

// js/actors/humans-clips.js
var LR = ["L", "R"];
var LEG = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [`c${i}_1`, `c${i}_2`]);
var D = Math.PI / 180;
var { sin, cos, abs, max, min, floor, PI, sqrt, acos, atan2 } = Math;
var TAU = PI * 2;
var sm = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var clamp = (x, a, b) => x < a ? a : x > b ? b : x;
var mix = (a, b, t) => a + (b - a) * t;
var fr = (x) => x - floor(x);
var hash = (n) => fr(sin(n * 127.1) * 43758.5453);
var wob = (t, s) => sin(t * 1.7 + s) * 0.5 + sin(t * 2.9 + s * 2.3) * 0.3 + sin(t * 5.3 + s * 0.7) * 0.2;
function leg(h, P, s, fwd, lift, out = 0, pitch = 0, turn = 2, lean = 0) {
  const a = h.len.thigh, b = h.len.shin, H = h.hipY - h.len.drop + P.p.y - h.len.ankle - lift, d = clamp(sqrt(fwd * fwd + H * H), abs(a - b) + 0.05, (a + b) * 0.9985), k = acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)), th = atan2(fwd, H) + acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), kn = PI - k;
  P.limb("thigh", s, th / D - lean, turn, out);
  P.limb("shin", s, -kn / D, 0, 0);
  P.limb("foot", s, -(th - kn) / D + pitch, 0, -out * 0.6);
}
function step(h, P, u, half, lift, { duty = 0.62, out = 1.5, toe = 24, heel = 14, drag = 0, lean = 0, turn = 3 } = {}) {
  for (let i = 0; i < 2; i++) {
    const s = i ? "R" : "L", v = fr(u + i * 0.5);
    let f, y, p;
    const k = s === "R" ? 1 - drag : 1;
    if (v < duty) {
      const q = v / duty;
      f = mix(half, -half, q) * k;
      y = 0.035 * h.size * sm(0.72, 1, q) * k;
      p = heel * (1 - sm(0, 0.16, q)) - toe * sm(0.7, 1, q);
    } else {
      const q = (v - duty) / (1 - duty), e = q * q * (3 - 2 * q);
      f = mix(-half, half, e) * k;
      y = (0.035 * (1 - sm(0, 0.3, q)) + sin(q * PI) * lift) * k + 4e-3;
      p = mix(-toe, heel, sm(0.15, 0.85, q)) * k;
    }
    leg(h, P, s, f, y * (h.size > 1.2 ? 1 : 1), out, p, turn, lean);
  }
}
var swing = (P, u, a, el, out = 6) => {
  const c = cos(u * TAU);
  P.limb("arm", "L", -c * a + 4, 0, out);
  P.limb("arm", "R", c * a + 4, 0, out);
  P.limb("fore", "L", el + max(0, -c) * a * 0.4, 0, 0);
  P.limb("fore", "R", el + max(0, c) * a * 0.4, 0, 0);
};
var hands = (P, a, b = a) => {
  P.hand("L", a);
  P.hand("R", b);
};
var C = (fn, o = {}) => ({ fn, len: 1, loop: true, ...o });
function walk(h, t, P, o = {}) {
  const u = t, z = h.size, half = (o.half ?? 0.33) * z, c2 = cos(u * TAU * 2 + 0.6), c1 = sin(u * TAU);
  P.p.y = (-0.022 - half * 0.085 / z + c2 * 0.012) * z;
  P.p.x = -c1 * 0.016 * z;
  P.set("hips", -(o.lean ?? 3), -cos(u * TAU) * 5, -c1 * 1.8);
  P.set("spine", 0, cos(u * TAU) * 4, c1 * 1.5);
  P.set("chest", -1, cos(u * TAU) * 4, c1 * 0.8);
  P.set("neck", 1, -cos(u * TAU) * 1.5, 0);
  P.set("head", (o.lean ?? 3) * 0.8, -cos(u * TAU) * 1.5, 0);
  step(h, P, u, half, (o.lift ?? 0.07) * z, { lean: -(o.lean ?? 3), ...o.step });
  swing(P, u, o.arm ?? 17, 15);
  hands(P, "rest");
}
function dead(h, t, P) {
  const u = t, z = h.size, half = 0.3 * z, s = h.seed, c1 = sin(u * TAU), c = cos(u * TAU), lurch = sm(0.2, 0.9, sin(u * TAU - 0.4));
  P.p.y = (-0.075 - lurch * 0.035) * z;
  P.p.x = -c1 * 0.035 * z;
  P.set("hips", -7, -c * 4, -c1 * 4 + 2);
  P.set("spine", -8, c * 3, c1 * 5);
  P.set("chest", -10, c * 7, c1 * 4 - 3);
  P.set("neck", -6 + sin(u * TAU * 2) * 4, 7 * sin(u * TAU - 1.1), 8);
  P.set("head", 12 + sin(u * TAU * 2 - 0.8) * 6, 9 * sin(u * TAU - 1.5), 12);
  step(h, P, u, half, 0.045 * z, { drag: 0.16, out: 3, toe: 18, heel: 4, lean: -7, turn: 7 });
  P.limb("arm", "L", 34 + c * 10 + wob(t * 2, s) * 5, -18, 10);
  P.limb("fore", "L", 38 + lurch * 20, 0, 0);
  P.limb("hand", "L", -10 + c1 * 12, -30, 0);
  P.limb("arm", "R", 8 - c * 14, -6, 7);
  P.limb("fore", "R", 12 + lurch * 8, 0, 0);
  P.limb("hand", "R", 12 - c1 * 8, 0, 0);
  hands(P, "claw", "dead");
  P.jaw = 0.35 + 0.15 * sin(u * TAU);
}
function climb(h, t, P) {
  const z = h.size, s = h.seed;
  P.p.z = 0.1 * z;
  P.p.y = -0.03 * z;
  const w = sin(t * TAU) * 7;
  P.set("hips", 4, w * 0.7, w * 0.5);
  P.set("spine", 4, -w * 0.4, -w * 0.4);
  P.set("chest", 6, -w * 0.6, 0);
  P.set("neck", 18, 0, wob(t, s) * 5);
  P.set("head", 26 + wob(t * 1.3, s) * 5, wob(t * 0.9, s + 2) * 16, wob(t, s + 4) * 9);
  for (let i = 0; i < 2; i++) {
    const q = i ? "R" : "L", v = fr(t + i * 0.5), up = v < 0.28 ? sm(0, 0.28, v) : 1 - sm(0.28, 1, v) * 1, go = v < 0.28 ? sin(v / 0.28 * PI) : 0;
    P.limb("arm", q, mix(112, 158, up) - go * 14, -32 - go * 10, mix(30, 13, up));
    P.limb("fore", q, mix(66, 15, up) + go * 26, 0, 0);
    P.limb("hand", q, -46 + go * 40, -34, 0);
    const lv = fr(t + i * 0.5 + 0.5), lu = lv < 0.28 ? sm(0, 0.28, lv) : 1 - sm(0.28, 1, lv);
    P.limb("thigh", q, mix(34, 88, lu), 46, mix(14, 34, lu));
    P.limb("shin", q, -mix(52, 112, lu), 0, 0);
    P.limb("foot", q, -24, 0, 0);
  }
  hands(P, "claw");
  P.jaw = 0.4;
}
function crawl(h, t, P, low = 1) {
  const z = h.size, w = sin(t * TAU);
  P.p.y = -h.hipY + (0.17 + 0.03 * abs(w)) * z;
  P.set("hips", -84, 0, w * 9);
  P.set("spine", 6, w * 4, -w * 10);
  P.set("chest", 12, w * 6, -w * 8);
  P.set("neck", 26, -w * 8, 0);
  P.set("head", 34, -w * 10, 8);
  for (let i = 0; i < 2; i++) {
    const q = i ? "R" : "L", v = fr(t + i * 0.5), r = v < 0.4 ? sm(0, 0.4, v) : 1 - sm(0.4, 1, v), air = v < 0.4 ? sin(v / 0.4 * PI) : 0;
    P.limb("arm", q, mix(74, 150, r) - air * 12, mix(30, -26, r), mix(36, 16, r) + air * 16);
    P.limb("fore", q, mix(98, 22, r), 0, 0);
    P.limb("hand", q, -28 + air * 20, -44, 0);
    const k = 1 - r;
    P.limb("thigh", q, 8 + k * 46, 30, 12 + k * 30);
    P.limb("shin", q, -16 - k * 74, 0, 0);
    P.limb("foot", q, -34, 0, 0);
  }
  hands(P, "sand");
  P.jaw = 0.5;
}
var F2 = ["f2R_1", "f2R_2", "f2R_3"];
var F3 = ["f3R_1", "f3R_2", "f3R_3"];
var still = (name) => (h, t, P) => {
  P.pose(name);
};
var between = (a, b, k, h, P) => {
  P.pose(a);
  h.B.pose(b);
  P.mix(h.B, k);
};
var CLIPS = {
  stand: C((h, t, P) => {
    P.pose(h.opts.idle || "stand");
    const w = sin(t * 0.37 + h.seed) * 0.5 + 0.5;
    P.add("hips", 0, 0, (w - 0.5) * 2.4);
    P.add("spine", 0, 0, -(w - 0.5) * 2.6);
    P.p.x += (w - 0.5) * 0.02 * h.size;
  }, { len: 60 }),
  walk: C((h, t, P) => walk(h, t, P, { half: 0.36 }), { stride: 1.26 }),
  walk_slow: C((h, t, P) => walk(h, t, P, { half: 0.25, lean: 1, arm: 8, lift: 0.045 }), { stride: 0.93 }),
  run: C((h, t, P) => walk(h, t, P, { half: 0.5, lean: 10, arm: 42, lift: 0.17, step: { duty: 0.42, toe: 34 } }), { stride: 2.67 }),
  walk_dead: C(dead, { stride: 1.05 }),
  stairs: C((h, t, P) => {
    walk(h, t, P, { half: 0.22, lean: 9, arm: 14, lift: 0.2 });
    P.p.y -= 0.03 * h.size;
  }, { stride: 0.84 }),
  crawl: C(crawl, { stride: 0.9 }),
  climb: C(climb, { stride: 1.05, vertical: true }),
  cling: C((h, t, P) => {
    climb(h, 0.31, P);
    const g = floor(t / 2.7), a = hash(g + h.seed), b = hash(g + 7), k = sm(0, 0.12, fr(t / 2.7));
    P.add("neck", (b - 0.5) * 12 * k, (a - 0.5) * 50 * k, 0);
    P.add("head", (b - 0.5) * 16 * k, (a - 0.5) * 60 * k, (b - 0.5) * 24 * k);
    P.add("chest", sin(t * 1.9) * 0.8, 0, 0);
  }, { len: 300 }),
  // frozen on the wall, only the head snaps round
  climb_over: C((h, t, P) => {
    climb(h, 0.3, P);
    h.B.clear();
    h.B.p.y = -0.5 * h.size;
    h.B.set("hips", -62);
    h.B.set("spine", 10);
    h.B.set("chest", 16);
    h.B.set("neck", 22);
    h.B.set("head", 26);
    for (const s of LR) {
      h.B.limb("arm", s, 74, 0, 18);
      h.B.limb("fore", s, 44);
      h.B.limb("hand", s, -60, -30);
      h.B.limb("thigh", s, s === "L" ? 96 : 20, 12, 16);
      h.B.limb("shin", s, s === "L" ? -100 : -40);
    }
    h.B.hand("L", "press");
    h.B.hand("R", "press");
    P.mix(h.B, sm(0, 0.8, t));
    h.B.clear();
    dead(h, 0.2, h.B);
    P.mix(h.B, sm(0.95, 1.8, t));
  }, { len: 1.8, loop: false }),
  hands_up: C((h, t, P) => {
    P.pose("limp");
    const a = wob(t * 0.8, h.seed) * 4;
    for (const s of LR) {
      const k = s === "L" ? 1 : -1;
      P.limb("arm", s, 104 + a * k, -26, 24);
      P.limb("fore", s, 46 - a * k);
      P.limb("hand", s, -62, -24);
    }
    P.hand("L", "press");
    P.hand("R", "press");
    P.set("neck", 6, 0, 8);
    P.set("head", 8, wob(t, 3) * 6, 14);
    P.jaw = 0.5 + 0.1 * sin(t);
  }, { len: 60 }),
  // palms on glass
  hands_out: C((h, t, P) => {
    P.pose("limp");
    for (const s of LR) {
      const a = wob(t * 0.7, s === "L" ? 1 : 4) * 4;
      P.limb("arm", s, 66 + a, -18, 10);
      P.limb("fore", s, 26 - a);
      P.limb("hand", s, -22, -46);
    }
    P.hand("L", "flat");
    P.hand("R", "flat");
  }, { len: 60 }),
  grab: C((h, t, P) => {
    P.pose("limp");
    const k = sin(t * TAU * 0.9), j = wob(t * 3, h.seed);
    P.p.y -= 0.05;
    leg(h, P, "L", 0.2 * h.size, 0, 3, 0, 4);
    leg(h, P, "R", -0.24 * h.size, 0.02, 4, -14, 10);
    P.set("hips", -6);
    P.set("spine", -9, j * 5, 0);
    P.set("chest", -11 + k * 4, k * 8, j * 5);
    P.set("neck", 10, -k * 6, 9);
    P.set("head", 16, j * 9, 14);
    for (const s of LR) {
      const q = s === "L" ? 1 : -1;
      P.limb("arm", s, 76 + k * q * 9, -20, 4 + j * 3);
      P.limb("fore", s, 34 - k * q * 16);
      P.limb("hand", s, -8, -36);
      P.hand(s, "grip");
    }
    P.jaw = 0.65 + 0.2 * k;
  }, { len: 1 / 0.9 * 10 }),
  reach: C((h, t, P) => {
    P.pose("limp");
    P.set("hips", -5, 6);
    P.set("spine", -7, 9);
    P.set("chest", -8, 14, 0);
    P.set("neck", 8, -12, 0);
    P.set("head", 12, -14, 6);
    const a = wob(t * 1.3, h.seed) * 3;
    P.limb("arm", "R", 84 + a, -22, 2);
    P.limb("fore", "R", 12 - a);
    P.limb("hand", "R", -14, -44);
    P.hand("R", "sand");
    P.jaw = 0.5;
  }, { len: 60 }),
  drag: C((h, t, P) => {
    walk(h, t, P, { half: 0.2, lean: 24, arm: 0, lift: 0.05 });
    for (const s of LR) {
      P.limb("arm", s, 24, -10, 5);
      P.limb("fore", s, 12);
      P.hand(s, "grip");
    }
  }, { stride: 0.65 }),
  knock: C((h, t, P) => {
    P.pose("stand");
    const u = t % 2.6, k = (c) => sm(c - 0.16, c - 0.04, u) * (1 - sm(c, c + 0.05, u)), hit = k(0.5) + k(0.95) + k(1.4);
    P.set("chest", 0, 6);
    P.limb("arm", "R", 58, -12, 8);
    P.limb("fore", "R", 92 + hit * 20);
    P.limb("hand", "R", hit * -26, -50);
    P.hand("R", "fist");
  }, { len: 2.6 }),
  point: C((h, t, P) => {
    P.pose(h.seated ? "sit" : "stand");
    const k = sm(0, 0.9, t);
    P.add("chest", 0, 12 * k);
    P.limb("arm", "R", mix(20, 86, k), -20 * k, 4);
    P.limb("fore", "R", mix(50, 7, k));
    P.limb("hand", "R", 0, -30 * k);
    P.hand("R", "point");
  }, { len: 4, loop: false }),
  wave: C((h, t, P) => {
    P.pose("stand");
    const a = sin(t * TAU * 0.55);
    P.limb("arm", "R", 126, 20, 34);
    P.limb("fore", "R", 48 + a * 16);
    P.limb("hand", "R", -6, 0, a * 12);
    P.hand("R", "flat");
    P.set("head", 2, 0, 8);
  }, { len: 20 / 0.55 }),
  // slow, a little too regular
  finger_curl: C((h, t, P) => {
    P.pose(h.poseName || "joss");
    const k = sm(0.1, 1.5, t) * (1 - sm(3.2, 4.4, t) * 0.7);
    for (let j = 0; j < 3; j++) {
      P.add(F2[j], 0, 0, -26 * k);
      P.add(F3[j], 0, 0, -18 * sm(0.5, 1.9, t));
    }
  }, { len: 4.5, loop: false, keep: true }),
  lie: C((h, t, P) => P.pose(h.lyingPose || "drowned"), { len: 1, loop: false, lying: true }),
  fall: C((h, t, P) => {
    const k = sm(0, 0.75, t);
    dead(h, 0.1, P);
    P.p.y -= sin(min(1, t / 0.5) * PI) * 0.1;
    h.B.pose(h.lyingPose || "drowned");
    P.mix(h.B, k * k);
  }, { len: 0.9, loop: false, lying: true }),
  get_up: C((h, t, P) => {
    P.pose(h.lyingPose || "drowned");
    const B = h.B;
    B.clear();
    B.p.y = -0.44 * h.size;
    B.set("hips", -58);
    B.set("spine", -8);
    B.set("chest", -6);
    B.set("neck", -18);
    B.set("head", -22, 0, 12);
    for (const s of LR) {
      B.limb("arm", s, 74, 0, 15);
      B.limb("fore", s, 14);
      B.limb("hand", s, -62, -30);
      B.limb("thigh", s, 82, 10, 14);
      B.limb("shin", s, -96);
      B.limb("foot", s, 20);
    }
    P.mix(B, sm(0.3, 1.5, t));
    B.clear();
    dead(h, 0.15, B);
    B.set("neck", -26, 0, 14);
    B.set("head", -26, 0, 20);
    P.mix(B, sm(1.6, 3, t));
    B.clear();
    dead(h, 0.15, B);
    P.mix(B, sm(3, 3.5, t));
  }, { len: 3.6, loop: false }),
  sit: C(still("sit"), { len: 1 }),
  sit_edge: C((h, t, P) => {
    P.pose("sit_edge");
    P.add("shinL", sin(t * 0.9) * 5);
    P.add("shinR", sin(t * 0.9 + 2) * 4);
  }, { len: 60 }),
  sit_up: C((h, t, P) => {
    between("back_sit", "slumped", sm(0.2, 2.2, t), h, P);
    P.add("head", 26 * sm(1.8, 2.8, t));
    P.lids = 1 - sm(2.2, 2.8, t);
  }, { len: 3, loop: false }),
  stand_up: C((h, t, P) => {
    between("sit", "stand", sm(0.2, 1.5, t), h, P);
    P.add("spine", -26 * sin(sm(0, 1.4, t) * PI));
  }, { len: 1.6, loop: false }),
  step_dock: C((h, t, P) => {
    const k = sm(0.1, 1.3, t), u = sm(1.2, 2.3, t), z = h.size, up = sin(u * PI);
    between("sit", "stand", k, h, P);
    P.add("spine", -24 * sin(k * PI));
    P.add("thighR", 58 * up);
    P.add("shinR", -66 * up);
    P.add("thighL", -8 * up);
    P.add("chest", -10 * up);
    P.p.z -= 0.45 * z * sm(1.6, 2.8, t);
    P.p.y += 0.3 * z * sm(1.7, 2.6, t);
  }, { len: 3, loop: false }),
  // gets up from the seat and steps ashore
  row: C((h, t, P) => {
    P.pose("row");
    const u = fr(t / 3.1), pull = u < 0.45 ? sm(0, 0.45, u) : 1 - sm(0.5, 1, u), lift = u > 0.45 ? sin((u - 0.45) / 0.55 * PI) : 0;
    P.set("hips", mix(-12, 12, pull));
    P.set("spine", mix(-16, 4, pull));
    P.set("chest", mix(-12, 6, pull));
    P.set("head", mix(16, -6, pull));
    for (const s of LR) {
      P.limb("thigh", s, mix(84, 62, pull) + 12 - 24 * pull, 8, 9);
      P.limb("arm", s, mix(74, 18, pull) + lift * 6, -14, 10 + pull * 12);
      P.limb("fore", s, mix(12, 78, pull));
      P.limb("hand", s, mix(0, -8, pull), -60);
    }
  }, { len: 3.1 }),
  work_bench: C((h, t, P) => {
    P.pose("stand");
    P.set("spine", -9);
    P.set("chest", -8);
    P.set("neck", -8);
    P.set("head", -12, sin(t * 0.5) * 8, 0);
    const a = sin(t * 2.1), b = sin(t * 1.3 + 1);
    P.limb("arm", "L", 30 + b * 3, -20, 6);
    P.limb("fore", "L", 66 - b * 6);
    P.limb("hand", "L", 0, -44);
    P.limb("arm", "R", 34 + a * 6, -20, 8);
    P.limb("fore", "R", 62 + a * 9);
    P.limb("hand", "R", a * 10, -40);
    P.hand("L", "grip");
    P.hand("R", "grip");
  }, { len: 60 }),
  offer: C((h, t, P) => {
    P.pose("stand");
    const k = sm(0, 1.3, t);
    P.set("spine", -4 * k);
    P.set("chest", -4 * k, 6 * k);
    P.limb("arm", "R", mix(4, 52, k), -12 * k, mix(7, 4, k));
    P.limb("fore", "R", mix(14, 46, k));
    P.limb("hand", "R", -6 * k, 74 * k, 0);
    P.hand("R", "flat", 1);
    P.set("head", -4 * k, 0, 0);
  }, { len: 1.5, loop: false }),
  // palm up, held out
  cover_face: C((h, t, P) => {
    P.pose("stand");
    const k = sm(0, 0.7, t), w = wob(t * 0.9, h.seed) * 2;
    P.p.y -= 0.05 * k;
    P.set("spine", -10 * k);
    P.set("chest", -12 * k + w * 0.3);
    P.set("neck", -14 * k);
    P.set("head", -14 * k, 7 * k, w * 0.4);
    for (const s of LR) {
      P.limb("arm", s, mix(4, 62, k) + w, -26 * k, mix(7, 9, k));
      P.limb("fore", s, mix(14, 126, k));
      P.limb("hand", s, 14 * k, -40 * k);
      P.hand(s, "flat");
    }
  }, { len: 60 }),
  sleep_chair: C((h, t, P) => {
    P.pose("sit");
    const b = sin(t * 1.15);
    P.set("hips", 8);
    P.set("spine", -6 + b * 0.5);
    P.set("chest", -12 + b);
    P.set("neck", -20, 5, 4);
    P.set("head", -18 - b * 0.5, 8, 7);
    for (const s of LR) {
      P.limb("arm", s, 14, -14, 6);
      P.limb("fore", s, 52);
      P.limb("hand", s, 0, -38);
    }
    P.lids = 1;
    P.jaw = 0.12;
  }, { len: 60 }),
  hold_window: C((h, t, P) => {
    P.pose("stand");
    const w = wob(t * 0.5, 2) * 1.5;
    P.set("spine", -4);
    P.set("head", 3, w * 3, 0);
    P.limb("arm", "R", 96 + w, -18, 16);
    P.limb("fore", "R", 34 - w);
    P.limb("hand", "R", -52, -20);
    P.hand("R", "press");
    P.limb("arm", "L", 8, 0, 8);
  }, { len: 60 }),
  // one palm on the glass
  haul: C((h, t, P) => {
    P.pose("stand");
    const u = fr(t / 2.2), k = u < 0.55 ? sm(0, 0.55, u) : 1 - sm(0.6, 1, u), z = h.size;
    P.p.y -= (0.16 - 0.05 * k) * z;
    P.p.z = 0.1 * k * z;
    leg(h, P, "L", 0.26 * z, 0, 4, 0, 8, -22 + 34 * k);
    leg(h, P, "R", -0.16 * z, 0, 6, -4, 14, -22 + 34 * k);
    P.set("hips", -22 + 34 * k);
    P.set("spine", -14 + 8 * k);
    P.set("chest", -10 + 4 * k);
    P.set("neck", 12);
    P.set("head", 10 - 10 * k);
    for (const s of LR) {
      P.limb("arm", s, 62 + 10 * k, -14, 3);
      P.limb("fore", s, 8 + 34 * k);
      P.limb("hand", s, -4, -40);
      P.hand(s, "grip");
    }
    P.jaw = 0.15 + 0.25 * k;
  }, { len: 22 }),
  lids_push: C((h, t, P) => {
    P.pose("sit_edge");
    const k = sm(0.3, 1.3, t) * (1 - sm(3, 4, t));
    P.limb("arm", "R", mix(10, 62, k), -30 * k, 6);
    P.limb("fore", "R", mix(22, 132, k));
    P.limb("hand", "R", -10 * k, -30);
    P.hand("R", "point");
    P.add("head", -6 * k);
    P.lids = k * sm(1, 1.5, t);
  }, { len: 4.2, loop: false, then: "sit_edge" }),
  // Silas closes his eye with a finger
  // ---- Bloated: round, slow, rolling from foot to foot ----
  bloated_walk: C((h, t, P) => {
    const z = h.size, w = sin(t * TAU);
    walk(h, t, P, { half: 0.19, lean: -5, arm: 6, lift: 0.035, step: { out: 7, turn: 14 } });
    P.p.x = -w * 0.05 * z;
    P.set("hips", 4, -cos(t * TAU) * 6, -w * 6);
    P.set("spine", 4, 0, w * 5);
    P.set("chest", 3, 0, w * 3);
    P.set("head", -4, 0, w * 6);
    for (const s of LR) {
      P.limb("arm", s, 8, 0, 30 + w * 3);
      P.limb("fore", s, 24);
    }
    hands(P, "dead");
  }, { stride: 1.02 }),
  // ---- Diver: still under water. Arms arrive half a second late ----
  diver_walk: C((h, t, P) => {
    const z = h.size, half = 0.24 * z, w = sin(t * TAU), late = sin(t * TAU - 1.9), lc = cos(t * TAU - 1.9);
    P.p.y = (-0.05 + cos(t * TAU * 2) * 0.012) * z;
    P.p.x = -w * 0.05 * z;
    P.set("hips", -9, -cos(t * TAU) * 6, -w * 4);
    P.set("spine", -6, 0, w * 3);
    P.set("chest", -5, late * 5, late * 2);
    step(h, P, t, half, 0.1 * z, { duty: 0.7, toe: 8, heel: 3, out: 5, lean: -9, turn: 8 });
    P.limb("arm", "L", 30 - lc * 22, -8, 26 + late * 7);
    P.limb("arm", "R", 30 + lc * 22, -8, 26 - late * 7);
    P.limb("fore", "L", 42 + late * 14);
    P.limb("fore", "R", 42 - late * 14);
    P.limb("hand", "L", late * 14, -20);
    P.limb("hand", "R", -late * 14, -20);
    hands(P, "rest");
  }, { stride: 1.02 }),
  diver_fall: C((h, t, P) => {
    const k = sm(0, 2.2, t), q = sm(1.6, 3.4, t);
    P.pose("kneel");
    h.B.pose("stand");
    P.mix(h.B, 1 - k);
    h.B.pose("face_down");
    P.mix(h.B, q * q);
  }, { len: 3.6, loop: false }),
  // ---- Crowe: never hurries. The chain arm hangs and swings like a load ----
  crowe_walk: C((h, t, P) => crowe(h, t, P, 0.33, 0.05), { stride: 1.05 }),
  crowe_climb: C((h, t, P) => crowe(h, t, P, 0.24, 0.2), { stride: 0.71 }),
  crowe_wind: C((h, t, P) => {
    crowe(h, 0.1, P, 0.2, 0);
    const k = sm(0, 1.3, t);
    P.set("hips", -4, -22 * k);
    P.set("spine", 2, -18 * k);
    P.set("chest", 5, -30 * k, -6 * k);
    P.set("head", 2, 44 * k);
    P.limb("arm", "R", mix(6, -38, k), 24 * k, mix(10, 74, k));
    P.limb("fore", "R", mix(8, 34, k));
    P.hand("R", "fist");
    P.limb("arm", "L", mix(6, 46, k), -10, 14);
  }, { len: 1.5, loop: false }),
  crowe_strike: C((h, t, P) => {
    crowe(h, 0.1, P, 0.26, 0);
    const a = sm(0, 0.3, t), b = sm(0.55, 1.5, t), k = a * (1 - b);
    P.set("hips", -10 * k, mix(-22, 30, a) * (1 - b));
    P.set("spine", -12 * k, mix(-18, 24, a) * (1 - b));
    P.set("chest", -14 * k, mix(-30, 34, a) * (1 - b));
    P.set("head", 8, -50 * k);
    P.limb("arm", "R", mix(-38, 92, a) * (1 - b) + 6 * b, -10, mix(74, 16, a) * (1 - b) + 10 * b);
    P.limb("fore", "R", mix(34, 6, a));
    P.hand("R", "fist");
  }, { len: 1.7 }),
  crowe_stagger: C((h, t, P) => {
    crowe(h, 0.1, P, 0.2, 0);
    const w = wob(t * 1.6, 2);
    P.p.y -= 0.1 * h.size;
    P.set("hips", 8, 0, w * 4);
    P.set("spine", 12, w * 8);
    P.set("chest", 10, w * 6);
    P.set("neck", -6, 26);
    P.set("head", -4, 30, 8);
    P.limb("arm", "L", 112 + w * 6, -50, 20);
    P.limb("fore", "L", 84);
    P.limb("hand", "L", -20, -50);
    P.hand("L", "flat");
    leg(h, P, "L", 0.22 * h.size, 0, 4);
    leg(h, P, "R", -0.3 * h.size, 0.03, 6, -14, 10);
  }, { len: 60 }),
  // ---- Tangle: every man does his own version of it ----
  tangle_roll: C((h, t, P) => {
    P.pose("limp");
    const s = h.seed, u = t * TAU;
    for (const q of LR) {
      const k = q === "L" ? 0 : 2;
      P.limb("arm", q, 70 + 50 * sin(u + s + k), -10 + 20 * wob(t, s), 26 + 16 * sin(u * 0.7 + s));
      P.limb("fore", q, 50 + 34 * sin(u * 1.3 + s * 2 + k));
      P.limb("thigh", q, 42 + 34 * sin(u + s * 1.7 + k), 10, 18);
      P.limb("shin", q, -58 - 34 * sin(u + s * 1.7 + k + 0.8));
    }
    P.set("head", 20 * sin(u * 0.5 + s), 34 * sin(u * 0.35 + s * 2), 16 * sin(u * 0.6));
    P.jaw = 0.5 + 0.4 * sin(t * 3 + s);
    hands(P, "claw");
  }, { stride: 2.4 }),
  tangle_wedge: C((h, t, P) => tangle(h, t, P, 0.35, 0), { len: 60 }),
  tangle_reach: C((h, t, P) => tangle(h, t, P, 0.8, 1), { len: 60 }),
  tangle_loosen: C((h, t, P) => {
    tangle(h, t, P, 0.2, 0);
    h.B.pose("curled");
    h.B.p.y = P.p.y;
    P.mix(h.B, sm(0, 2.5, t));
  }, { len: 3, loop: false }),
  // ---- Hermit: the crab does the walking, the man is its coat. Extra bones c1..c8 (legs), k1, k2 (claws) ----
  hermit_lie: C((h, t, P) => {
    P.pose("drowned");
    crab(h, P, t, 0, 0);
  }, { len: 60 }),
  hermit_rise: C((h, t, P) => {
    P.pose("drowned");
    worn(h, 0.3, h.B, 0.1);
    P.mix(h.B, sm(0.2, 1.3, t));
    crab(h, P, t, sm(0.2, 1.2, t), 0);
  }, { len: 1.4, loop: false }),
  hermit_scuttle: C((h, t, P) => {
    worn(h, t, P, 1);
    crab(h, P, t, 1, 1);
  }, { stride: 0.7, sideways: true }),
  hermit_strike: C((h, t, P) => {
    worn(h, t, P, 0.3);
    const k = sin(t * TAU * 1.2);
    P.add("chest", -16 * max(0, k));
    P.limb("arm", "L", 84 + k * 40, -10, 16);
    P.limb("arm", "R", 84 - k * 40, -10, 16);
    crab(h, P, t, 1, 0.25);
  }, { len: 20 / 1.2 }),
  hermit_wave: C((h, t, P) => {
    worn(h, t, P, 0.15);
    const a = sin(t * 2.2);
    P.limb("arm", "R", 128 + a * 8, 0, 30 + a * 22);
    P.limb("fore", "R", 20 + a * 24);
    P.limb("hand", "R", 24, 0, 0);
    crab(h, P, t, 1, 0);
  }, { len: 60 })
  // it has seen people wave
};
function crowe(h, t, P, half, lift) {
  const z = h.size, w = sin(t * TAU), c = cos(t * TAU);
  P.p.y = (-0.035 + cos(t * TAU * 2 + 0.6) * 0.012) * z;
  P.p.x = -w * 0.03 * z;
  P.set("hips", -4, -c * 4, -w * 3);
  P.set("spine", -3, c * 2, w * 2);
  P.set("chest", -3, c * 4, w * 2 - 3);
  P.set("neck", -3, 0, 0);
  P.set("head", 2, 0, 0);
  step(h, P, t, half * z, max(0.05, lift) * z, { duty: 0.68, toe: 14, heel: 9, out: 3, lean: -4, turn: 6 });
  P.limb("arm", "L", -c * 12 + 4, 0, 9);
  P.limb("fore", "L", 16);
  const l = sin(t * TAU - 1.2);
  P.limb("arm", "R", 4 + l * 7, 0, 11);
  P.limb("fore", "R", 9 + l * 3);
  P.hand("L", "rest");
  P.hand("R", "fist");
}
function tangle(h, t, P, k, r) {
  P.pose("curled");
  P.p.y = 0;
  P.set("hips");
  const s = h.seed, w = (n, f = 1) => wob(t * f, s + n);
  P.set("spine", -8 + w(1) * 10 * k, w(2) * 14 * k, w(3) * 8 * k);
  P.set("chest", -8 + w(4) * 12 * k, w(5) * 18 * k);
  P.set("neck", w(6) * 16, w(7) * 22, w(8) * 10);
  P.set("head", 4 + w(9) * 20, w(10) * 34, w(11) * 16);
  for (const q of LR) {
    const n = q === "L" ? 0 : 20;
    P.limb("arm", q, 60 + r * 28 + w(12 + n) * 36 * k, -14, 14 + w(13 + n) * 16);
    P.limb("fore", q, 60 - r * 40 + w(14 + n) * 26 * k);
    P.limb("thigh", q, 62 + w(15 + n) * 22 * k, 6, 12);
    P.limb("shin", q, -84 + w(16 + n) * 22 * k);
  }
  P.hand("L", "claw");
  P.hand("R", r ? "sand" : "claw");
  P.jaw = 0.35 + 0.35 * abs(w(17, 2));
}
function worn(h, t, P, k) {
  const w = sin(t * TAU * 2) * k;
  P.pose("limp");
  P.p.y = (0.1 + abs(w) * 0.02) * h.size;
  P.set("hips", -22, 0, w * 3);
  P.set("spine", -16, 0, w * 4);
  P.set("chest", -14, 0, -w * 5);
  P.set("neck", -34, 0, 12 + w * 9);
  P.set("head", -30, 10, 18 + w * 12);
  for (const s of LR) {
    P.limb("arm", s, 34 + w * 5, -10, 26);
    P.limb("fore", s, 30);
    P.limb("hand", s, 38, 0, 0);
    P.limb("thigh", s, 34 + w * 6, 4, 8);
    P.limb("shin", s, -66 - w * 6);
    P.limb("foot", s, -36);
  }
  hands(P, "dead");
  P.jaw = 0.5;
}
function crab(h, P, t, up, go) {
  P.lift = mix(0.25, 0, up) + sin(t * 2.1) * 6e-3 * up;
  for (let i = 1; i < 9; i++) {
    const sd = i < 5 ? 1 : -1, u = fr(t * 1 + i % 2 * 0.5 + i * 0.06), lift = u < 0.4 ? sin(u / 0.4 * PI) : 0, sw = (u < 0.4 ? mix(-1, 1, u / 0.4) : mix(1, -1, (u - 0.4) / 0.6)) * go;
    P.set(LEG[i][0], 0, sw * 16, sd * (mix(-34, 0, up) + lift * 20 * go + sin(t * 3 + i) * 1.5));
    P.set(LEG[i][1], 0, 0, -sd * (mix(-50, 0, up) + lift * 26 * go));
  }
  for (const s of LR) {
    const q = s === "L" ? 1 : -1;
    P.set(s === "L" ? "kL_1" : "kR_1", sin(t * 2.3 + q) * 6 * up, q * 10 * sin(t * 1.1), 0);
    P.set(s === "L" ? "kL_2" : "kR_2", 0, 0, q * 8 * max(0, sin(t * 5.1 + q)));
  }
}

// js/actors/humans-pose.js
var HANDS = {
  rest: { curl: [[8, 10, 12], [14, 20, 14], [18, 24, 16], [22, 27, 18], [26, 30, 20]] },
  flat: { curl: [[-6, 2, 4], [2, 4, 3], [2, 5, 3], [3, 6, 4], [5, 8, 5]], spread: [0, 4, 1, -2, -6] },
  press: { curl: [[-10, 0, 2], [-4, 6, 10], [-5, 6, 10], [-4, 6, 10], [-3, 8, 10]], spread: [-8, 10, 3, -5, -13] },
  claw: { curl: [[10, 26, 30], [8, 52, 42], [10, 55, 44], [12, 55, 44], [16, 54, 42]], spread: [-6, 8, 2, -5, -12] },
  dead: { curl: [[2, 16, 18], [10, 32, 22], [20, 40, 26], [26, 42, 28], [30, 40, 28]], spread: [0, 5, 1, -3, -8] },
  sand: { curl: [[-4, 14, 22], [0, 22, 20], [-2, 26, 24], [2, 28, 24], [6, 26, 22]], spread: [-10, 9, 2, -6, -13] },
  fist: { curl: [[22, 38, 44], [68, 92, 62], [72, 96, 64], [74, 96, 64], [74, 94, 62]] },
  grip: { curl: [[16, 30, 30], [46, 62, 40], [50, 64, 42], [54, 66, 44], [58, 66, 44]] },
  point: { curl: [[20, 30, 30], [4, 6, 4], [58, 80, 50], [64, 84, 52], [66, 84, 52]] }
};
var LEGS_SIT = { thigh: [84, 6, 7], shin: [-82, 0, 0], foot: [0, 0, 0], up: [0, -0.86, 0] };
var POSES = {
  stand: { arm: [4, 0, 7], fore: [14, 0, 0], thigh: [1, 2, 1.5], shin: [-3, 0, 0], foot: [2, 0, 0], hand: "rest", up: [0, -2e-3, 0] },
  limp: { spine: [-5, 0, 0], chest: [-9, 0, 2], neck: [-12, 4, 4], head: [-14, 6, 7], arm: [6, -4, 5], fore: [8, 0, 0], handL: [6, -10, 0], handR: [10, -6, 0], thigh: [7, 3, 2], shin: [-13, 0, 0], foot: [6, 0, 0], hand: "dead", up: [0, -0.012, 0], jaw: 0.25, lids: 0.1 },
  // ---- on the sand ----
  // on his front, one arm stretched up the sand, head low, chin in the sand, mouth open, looking past you
  joss: { hips: [-90, 0, 0], spine: [2, 2, 3], chest: [3, 5, 5], neck: [31, 4, 5], head: [33, 5, 12], armR: [170, -34, 14], foreR: [10, 0, 0], handR: [-8, -58, 0], armL: [-10, -24, 24], foreL: [18, 0, 0], handL: [6, -30, 0], thighL: [2, 6, 7], shinL: [-9, 0, 0], thighR: [14, 14, 17], shinR: [-30, 0, 0], foot: [-42, 0, 0], handPoseR: "sand", handPoseL: "fist", jaw: 0.8, lids: 0.04, eyes: [6, 10], meta: 1 },
  joss_moved: { base: "joss", neck: [31, 14, 5], head: [34, 20, 6], armR: [172, -34, 8], foreR: [4, 0, 0], eyes: [7, 22], jaw: 0.62 },
  drowned: { hips: [-90, 0, 0], spine: [1, -2, -2], chest: [2, -5, -3], neck: [6, -26, 2], head: [6, -38, 6], armL: [150, -40, 34], foreL: [44, 0, 0], handL: [-4, -40, 0], armR: [-8, -20, 20], foreR: [16, 0, 0], handR: [8, -34, 0], thighL: [3, 4, 6], shinL: [-7, 0, 0], thighR: [24, 20, 22], shinR: [-46, 0, 0], foot: [-44, 0, 0], handPoseL: "sand", handPoseR: "dead", jaw: 0.45, lids: 0.25, eyes: [-4, -8] },
  face_down: { hips: [-90, 0, 0], neck: [-4, 5, 0], head: [-5, 8, 4], arm: [-12, -26, 26], fore: [14, 0, 0], hand: "dead", handL: [6, -36, 0], handR: [6, -30, 0], thigh: [0, 5, 6], shin: [-6, 0, 0], foot: [-46, 0, 0], lids: 0.5, jaw: 0.3 },
  back: { hips: [-90, 180, 0], spine: [-2, 0, 2], chest: [4, 3, 3], neck: [-4, 10, 0], head: [2, 24, 8], armL: [-6, 30, 40], foreL: [24, 0, 0], armR: [-4, 20, 62], foreR: [58, 0, 0], handL: [0, 24, 0], thigh: [4, 16, 8], shin: [-8, 0, 0], foot: [-24, 0, 0], hand: "dead", jaw: 0.5, lids: 0.18, eyes: [8, 4] },
  hands_folded: { hips: [-90, 180, 0], neck: [-5, 0, 0], head: [-6, 0, 0], armL: [20, -38, 9], armR: [20, -38, 9], foreL: [86, 0, 0], foreR: [80, 0, 0], handL: [6, -24, 0], handR: [0, -24, 0], thigh: [1, 7, 2], shin: [-2, 0, 0], foot: [-30, 0, 0], hand: "flat", jaw: 0.05, lids: 1 },
  side: { hips: [-90, 84, 0], spine: [-9, 0, 4], chest: [-14, 6, 6], neck: [-12, 4, 10], head: [-8, 6, 12], armL: [78, -8, -4], foreL: [42, 0, 0], armR: [44, -30, -16], foreR: [36, 0, 0], thighL: [38, 0, 4], shinL: [-58, 0, 0], thighR: [20, -4, -6], shinR: [-44, 0, 0], foot: [-26, 0, 0], hand: "dead", jaw: 0.35, lids: 0.3 },
  curled: { hips: [-90, 84, 0], spine: [-20, 0, 2], chest: [-24, 0, 4], neck: [-22, 0, 6], head: [-16, 0, 8], armL: [62, -24, -6], foreL: [112, 0, 0], armR: [58, -24, -8], foreR: [104, 0, 0], thighL: [98, 0, 3], shinL: [-112, 0, 0], thighR: [86, 0, -3], shinR: [-106, 0, 0], foot: [-16, 0, 0], hand: "fist", jaw: 0.1, lids: 0.8 },
  slumped: { hips: [14, 0, 4], spine: [-16, 0, 5], chest: [-20, 0, 7], neck: [-20, 6, 9], head: [-18, 10, 10], armL: [10, -8, 10], foreL: [22, 0, 0], armR: [4, -14, 16], foreR: [14, 0, 0], thighL: [72, 12, 9], shinL: [-16, 0, 0], thighR: [70, 16, 16], shinR: [-30, 0, 0], foot: [-16, 0, 0], hand: "dead", up: [0, -0.9, 0], jaw: 0.3, lids: 0.45 },
  hauled: { hips: [-90, 0, 0], neck: [-6, 8, 2], head: [-10, 10, 4], armL: [172, -20, 9], armR: [174, -20, 9], fore: [8, 0, 0], hand: [-6, -50, 0], thigh: [0, 5, 4], shin: [-5, 0, 0], foot: [-46, 0, 0], handPoseL: "dead", handPoseR: "dead", jaw: 0.4, lids: 0.2 },
  // dragged by the wrists
  back_sit: { base: "hands_folded", hips: [90, 0, 0] },
  // the same, feet along the yaw direction: where sit_up starts
  // ---- sitting ----
  sit: { ...LEGS_SIT, spine: [-3, 0, 0], chest: [-5, 0, 0], neck: [2, 0, 0], head: [3, 0, 0], arm: [22, -12, 5], fore: [58, 0, 0], handL: [0, -38, 0], handR: [0, -38, 0], hand: "rest" },
  sit_edge: { thigh: [80, 4, 5], shin: [-66, 0, 0], foot: [-16, 0, 0], up: [0, -0.86, 0], spine: [-7, 0, 0], chest: [-8, 0, 0], neck: [-3, 0, 0], head: [-5, 0, 0], armL: [10, -6, 9], armR: [10, -6, 9], foreL: [22, 0, 0], foreR: [22, 0, 0], handL: [-28, -40, 0], handR: [-28, -40, 0], hand: "flat" },
  row: { ...LEGS_SIT, thigh: [72, 8, 9], shin: [-58, 0, 0], spine: [-8, 0, 0], chest: [-8, 0, 0], arm: [48, -14, 10], fore: [42, 0, 0], handL: [0, -66, 0], handR: [0, -66, 0], hand: "grip" },
  kneel: { thigh: [-4, 4, 6], shin: [-96, 0, 0], foot: [-40, 0, 0], up: [0, -0.43, 0], spine: [-6, 0, 0], arm: [14, 0, 8], fore: [24, 0, 0], hand: "rest" },
  hang: { arm: [176, -10, 8], fore: [12, 0, 0], neck: [-14, 0, 4], head: [-18, 0, 6], thigh: [3, 4, 3], shin: [-9, 0, 0], foot: [-38, 0, 0], hand: "claw", jaw: 0.3 }
};

// js/actors/humans-parts.js
function findExtras(h, V, Q) {
  const x = { eels: [], hair: [], fish: [], chain: null }, B = h.bones;
  let any = false;
  const chainOf = (p, out) => {
    for (let i = 0; i < 20; i++) {
      const c = [];
      for (let j = 1; j < 6 && B[`${p}${i}_${j}`]; j++) c.push(h.index[`${p}${i}_${j}`]);
      if (!c.length) break;
      out.push(c);
      any = true;
    }
  };
  chainOf("e", x.eels);
  chainOf("hr", x.hair);
  for (let i = 1; B["fish_" + i]; i++) {
    x.fish.push(h.index["fish_" + i]);
    any = true;
  }
  if (B.ch_1) {
    const b = [];
    for (let i = 1; B["ch_" + i]; i++) b.push(B["ch_" + i]);
    x.chain = { b, last: V(), v: V(), acc: V(), tilt: V(), rate: V(), on: false };
    any = true;
  }
  if (B.lj1) {
    x.heap = B.lj1;
    any = true;
  }
  return any ? x : null;
}
var CORE = ["hips", "spine", "chest"];
var fing = (s) => [1, 2, 3, 4, 5].flatMap((f) => [`f${f}${s}_1`, `f${f}${s}_2`, `f${f}${s}_3`]);
var DEFAULT_LIMBS = [["chest", ["head", "jaw"], 9], ["neck", ["head", "jaw"], 9], ["armL", ["foreL", "twistL", "handL"]], ["armR", ["foreR", "twistR", "handR"]], ["foreL", ["handL", "twistL"]], ["foreR", ["handR", "twistR"]], ["handL", fing("L")], ["handR", fing("R")], ["thighL", ["shinL", "footL"]], ["thighR", ["shinR", "footR"]], ["shinL", ["footL", "toeL"]], ["shinR", ["footR", "toeR"]]];
function makeSamples(h) {
  const out = {}, m = h.levels[2][0] || h.levels[0][0], g = m.geometry, p = g.attributes.position, j = g.attributes.skinIndex, w = g.attributes.skinWeight, V = h.bones.hips.position.constructor, v = new V(), step2 = Math.max(1, Math.floor(p.count / 1400));
  for (let i = 0; i < p.count; i += step2) {
    let b = 0, bw = 0;
    for (let k = 0; k < 4; k++) {
      const x = w.getComponent(i, k);
      if (x > bw) {
        bw = x;
        b = j.getComponent(i, k);
      }
    }
    const bone = m.skeleton.bones[b];
    v.fromBufferAttribute(p, i).applyMatrix4(m.skeleton.boneInverses[b]);
    (out[bone.name] ??= []).push(v.clone());
  }
  return out;
}

// js/actors/humans-human.js
var D2 = Math.PI / 180;
var clamp2 = (x, a, b) => x < a ? a : x > b ? b : x;
var LR2 = ["L", "R"];
var SIDE = { L: {}, R: {} };
var FNG = { L: [], R: [] };
for (const S of LR2) {
  for (const b of ["shoulder", "arm", "fore", "twist", "hand", "thigh", "shin", "foot", "toe", "lid", "eye"]) SIDE[S][b] = b + S;
  for (let f = 1; f < 6; f++) FNG[S].push([1, 2, 3].map((j) => `f${f}${S}_${j}`));
}
function createHumanClass(ctx, mats) {
  const { THREE } = ctx, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const e1 = new THREE.Euler(), q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), m1 = new THREE.Matrix4(), X = V().set(1, 0, 0), Y = V().set(0, 1, 0);
  class Poser {
    // one full pose: a turn for every bone and where the hips are
    constructor(h) {
      this.h = h;
      this.q = new Float32Array(h.list.length * 4);
      this.p = V();
      this.clear();
    }
    clear() {
      const q = this.q;
      q.fill(0);
      for (let i = 3; i < q.length; i += 4) q[i] = 1;
      this.p.set(0, 0, 0);
      this.jaw = 0;
      this.lift = 0;
      this.lids = this.h.lidBase;
      this.eyeX = this.eyeY = 0;
      return this;
    }
    copy(o) {
      this.q.set(o.q);
      this.p.copy(o.p);
      this.jaw = o.jaw;
      this.lift = o.lift;
      this.lids = o.lids;
      this.eyeX = o.eyeX;
      this.eyeY = o.eyeY;
      return this;
    }
    // limbs turn x (forward), then z (out from the body), then y (about their own length)
    set(bone, x = 0, y = 0, z = 0) {
      const i = this.h.index[bone];
      if (i === void 0) return this;
      e1.set(x * D2, y * D2, z * D2, "XZY");
      q1.setFromEuler(e1);
      q1.toArray(this.q, i * 4);
      return this;
    }
    add(bone, x = 0, y = 0, z = 0) {
      const i = this.h.index[bone];
      if (i === void 0) return this;
      e1.set(x * D2, y * D2, z * D2, "XZY");
      q1.setFromEuler(e1);
      q2.fromArray(this.q, i * 4).multiply(q1).toArray(this.q, i * 4);
      return this;
    }
    turn(i, x, y, z) {
      e1.set(x * D2, y * D2, z * D2, "XZY");
      q1.setFromEuler(e1).toArray(this.q, i * 4);
    }
    // the same by number
    lift = 0;
    // metres the crab's body sinks
    // mirrored limb: +y turns outward, +z lifts away from the body, on both sides
    limb(b, s, x = 0, y = 0, z = 0) {
      if (b === "hand") this.set(SIDE[s].twist, 0, (s === "L" ? y : -y) * 0.5, 0);
      return s === "L" ? this.set(SIDE.L[b], x, y, -z) : this.set(SIDE.R[b], x, -y, z);
    }
    hand(s, name, k = 1) {
      const H = HANDS[name] || HANDS.rest, g = s === "L" ? 1 : -1;
      for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) {
        const c = H.curl[f][j] * k, sp = j === 0 ? (H.spread?.[f] || 0) * k : 0;
        if (f) this.set(FNG[s][f][j], sp, 0, c * g);
        else this.set(FNG[s][0][j], c * 0.55 + (j ? 0 : sp), 0, c * g * 0.62);
      }
      return this;
    }
    pose(name) {
      const c = this.h.compiled(name);
      return c ? this.copy(c) : this;
    }
    write(name) {
      const P = POSES[name];
      if (!P) return this;
      if (P.base) this.write(P.base);
      else this.clear();
      for (const k in P) {
        const v = P[k];
        if (k === "base" || k === "meta") continue;
        if (k === "jaw") this.jaw = v;
        else if (k === "lids") this.lids = v;
        else if (k === "eyes") {
          this.eyeX = v[0];
          this.eyeY = v[1];
        } else if (k === "up") this.p.set(v[0] * this.h.size, v[1] * this.h.size, v[2] * this.h.size);
        else if (k === "hand" && typeof v === "string") {
          this.hand("L", v);
          this.hand("R", v);
        } else if (k === "handPoseL") this.hand("L", v);
        else if (k === "handPoseR") this.hand("R", v);
        else if (this.h.index[k] !== void 0) {
          if (/[LR]$/.test(k)) this.limb(k.slice(0, -1), k.slice(-1), v[0], v[1], v[2]);
          else this.set(k, v[0], v[1], v[2]);
        } else {
          this.limb(k, "L", v[0], v[1], v[2]);
          this.limb(k, "R", v[0], v[1], v[2]);
        }
      }
      return this;
    }
    mix(o, t) {
      const a = this.q, b = o.q;
      for (let i = 0; i < a.length; i += 4) {
        let d = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3], s = d < 0 ? -t : t, r = 1 - t, x = a[i] * r + b[i] * s, y = a[i + 1] * r + b[i + 1] * s, z = a[i + 2] * r + b[i + 2] * s, w = a[i + 3] * r + b[i + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
        a[i] = x * l;
        a[i + 1] = y * l;
        a[i + 2] = z * l;
        a[i + 3] = w * l;
      }
      this.p.lerp(o.p, t);
      this.jaw += (o.jaw - this.jaw) * t;
      this.lift += (o.lift - this.lift) * t;
      this.lids += (o.lids - this.lids) * t;
      this.eyeX += (o.eyeX - this.eyeX) * t;
      this.eyeY += (o.eyeY - this.eyeY) * t;
      return this;
    }
  }
  return class Human {
    constructor(name, gltf, o = {}) {
      this.name = name;
      this.opts = o;
      this.seed = o.seed ?? ctx.rng.int?.(0, 9999) ?? 1;
      const root = this.root = ctx.assets.clone(gltf.scene.children.length === 1 && gltf.scene.children[0].name === name ? gltf.scene.children[0] : gltf.scene);
      this.meta = { ...root.userData };
      root.name = name;
      root.userData.human = this;
      this.bones = {};
      this.list = [];
      this.index = {};
      this.skinned = [];
      this.levels = [[], [], []];
      const kind = o.skin || this.meta.skin || "dead";
      const clear = [];
      root.traverse((n) => {
        if (n.isBone) {
          this.bones[n.name] = n;
          this.index[n.name] = this.list.length;
          this.list.push(n);
        }
        if (n.isSkinnedMesh) {
          const g = n.parent !== root && n.parent.userData.lod !== void 0 ? n.parent : n, l = g.userData.lod ?? n.userData.lod ?? 0, mn = n.material.name;
          n.material = mn === "skin" ? mats.get(kind) : mats.get(mn === "cloth" && n.geometry.attributes.uv1 ? "cloth_s" : o.dry && (mn === "cloth" || mn === "hair") ? mn + "_dry" : mn);
          this.levels[l].push(n);
          this.skinned.push(n);
          n.receiveShadow = true;
          if (mn === "jelly") clear.push([n, l]);
          n.castShadow = mn !== "hair" && mn !== "eye";
          n.boundingSphere = new THREE.Sphere(V(), 1.35 * (this.meta.height || 1.75) / 1.75);
          n.boundingBox = new THREE.Box3(v1.set(-1.4, -0.2, -1.4), v2.set(1.4, 2.4, 1.4));
        }
      });
      for (const [n, l] of clear) {
        const d2 = new THREE.SkinnedMesh(n.geometry, mats.get("jelly_depth"));
        d2.bind(n.skeleton, n.bindMatrix);
        d2.boundingSphere = n.boundingSphere;
        d2.boundingBox = n.boundingBox;
        d2.frustumCulled = n.frustumCulled;
        n.parent.add(d2);
        d2.position.copy(n.position);
        d2.quaternion.copy(n.quaternion);
        d2.scale.copy(n.scale);
        n.renderOrder = 1;
        this.levels[l].push(d2);
      }
      this.rest = this.list.map((b) => b.position.clone());
      this.size = (this.meta.height || 1.75) / 1.75;
      this.hipY = this.bones.hips.position.y;
      this.lidBase = o.lids ?? 0.12;
      const d = (a, b) => this.bones[a] && this.bones[b] ? this.bones[b].position.length() : 0.4;
      this.len = { arm: d("armL", "foreL"), fore: d("foreL", "handL"), thigh: d("thighL", "shinL"), shin: d("shinL", "footL"), drop: -this.bones.thighL.position.y, ankle: this.hipY + this.bones.thighL.position.y + this.bones.shinL.position.y + this.bones.footL.position.y };
      this.cache = /* @__PURE__ */ new Map();
      this.A = new Poser(this);
      this.B = new Poser(this);
      this.now = new Poser(this);
      this.old = new Poser(this);
      this.clip = null;
      this.t = 0;
      this.speed = 1;
      this.fade = 1;
      this.fadeT = 0;
      this.static = true;
      this.dirty = true;
      this.still = false;
      this.was = V();
      this.rate = 0;
      this.extra = findExtras(this, V, Q);
      this.morphs = this.skinned.filter((m) => m.morphTargetInfluences?.length);
      this.lookAt = null;
      this.lookK = 0;
      this.lookYaw = this.lookPitch = 0;
      this.eyeAt = null;
      this.jawT = null;
      this.jawV = 0;
      this.speaker = null;
      this.lidT = null;
      this.blink = 0;
      this.nextBlink = 2;
      this.breath = o.breath ?? 0;
      this.sway = o.sway ?? 0;
      this.twitch = 0;
      this.ik = { footL: null, footR: null, handL: null, handR: null };
      this.wet = 1;
      this.driven = null;
      this.lod = -1;
      this.ready = true;
      this.pose("stand");
      this.now.copy(this.A);
      this.setLOD(o.lod ?? 0);
      this.apply();
    }
    // Poses are worked out once per person. Lying ones are lifted or dropped so that chest and hips rest on the root's own level.
    compiled(name) {
      let c = this.cache.get(name);
      if (c) return c;
      const P = POSES[name];
      if (!P) return null;
      c = new Poser(this).write(name);
      this.cache.set(name, c);
      let hip = P.hips, up = P.up;
      for (let b = P.base; b && POSES[b]; b = POSES[b].base) {
        hip ??= POSES[b].hips;
        up ??= POSES[b].up;
      }
      c.lying = !!hip && Math.abs(hip[0]) > 55;
      if (c.lying && !up) {
        const keep = this.now;
        this.now = c;
        this.apply(true);
        const S = this.samples ??= makeSamples(this);
        this.root.updateWorldMatrix(true, true);
        m1.copy(this.root.matrixWorld).invert();
        let low = 9;
        for (const n of CORE) for (const p of S[n] || []) {
          v1.copy(p).applyMatrix4(this.bones[n].matrixWorld).applyMatrix4(m1);
          if (v1.y < low) low = v1.y;
        }
        c.p.y = -low - 0.012;
        this.now = keep;
        this.apply(true);
      }
      return c;
    }
    // ---- public ----
    // stride clips (walks, crawls, climbs) move on by the distance the root really travels. rate: metres a second, to run one on the spot.
    play(clip, { fade = 0.35, loop = true, speed = 1, then = null, at = 0, rate = 0 } = {}) {
      const c = CLIPS[clip];
      if (!c) {
        if (POSES[clip]) return this.pose(clip, fade);
        return this;
      }
      this.rate = rate;
      if (c === this.clip && loop && c.loop !== false && fade > 0) {
        this.speed = speed;
        return this;
      }
      this.was.copy(this.root.position);
      this.old.copy(this.now);
      this.clip = c;
      this.clipName = clip;
      this.loop = loop && c.loop !== false;
      this.speed = speed;
      this.t = at;
      this.fade = fade;
      this.fadeT = 0;
      this.static = false;
      this.then = then;
      this.ended = false;
      this.dirty = true;
      return this;
    }
    pose(name, fade = 0) {
      if (!POSES[name]) return CLIPS[name] ? this.play(name, { fade, loop: CLIPS[name].loop }) : this;
      this.old.copy(this.now);
      this.A.pose(name);
      this.poseName = name;
      this.clip = null;
      this.clipName = null;
      this.static = true;
      this.fade = fade;
      this.fadeT = 0;
      this.dirty = true;
      if (!fade) {
        this.now.copy(this.A);
        this.apply();
      }
      return this;
    }
    look(p) {
      this.lookAt = p ? (this._look ??= V()).copy(p) : null;
      this.dirty = true;
      return this;
    }
    eyes(p) {
      this.eyeAt = p ? (this._eye ??= V()).copy(p) : null;
      this.dirty = true;
      return this;
    }
    jaw(v) {
      this.jawT = v;
      this.dirty = true;
      return this;
    }
    lids(v) {
      this.lidT = v;
      this.dirty = true;
      return this;
    }
    face(name, v) {
      for (const m of this.morphs) {
        const i = m.morphTargetDictionary?.[name];
        if (i !== void 0) m.morphTargetInfluences[i] = v;
      }
      return this;
    }
    reach(s, p, k = 1) {
      const n = "hand" + s;
      this.ik[n] = p ? Object.assign(this.ik[n] || { p: V() }, { k }) : null;
      if (p) this.ik[n].p.copy(p);
      this.dirty = true;
      return this;
    }
    plant(s, p, k = 1) {
      const n = "foot" + s;
      this.ik[n] = p ? Object.assign(this.ik[n] || { p: V() }, { k }) : null;
      if (p) this.ik[n].p.copy(p);
      this.dirty = true;
      return this;
    }
    ragdoll(on, o) {
      if (on) {
        this.driven = ctx.sys.physics?.ragdoll?.(this, o || {}) || null;
        return this.driven;
      }
      if (this.driven) {
        this.driven.stop?.();
        this.driven = null;
        if (!this.dead) this.caught(o?.y);
      }
      this.dirty = true;
      return null;
    }
    // after a ragdoll: the same bones in the same place, but the root back on the ground under him and the head along his yaw, so a clip can take over without a jump
    caught(y) {
      const H = this.bones.hips, r = this.root, N = this.now, L = this.list, i = this.index.hips;
      r.updateWorldMatrix(true, true);
      v1.setFromMatrixPosition(H.matrixWorld);
      H.getWorldQuaternion(q1);
      v2.setFromMatrixPosition(this.bones.head.matrixWorld).sub(v1);
      if (Math.hypot(v2.x, v2.z) > 0.2) this.yaw = Math.atan2(v2.x, -v2.z);
      for (let k = 0; k < L.length; k++) L[k].quaternion.toArray(N.q, k * 4);
      r.position.set(v1.x, y ?? v1.y - 0.17, v1.z);
      r.quaternion.setFromAxisAngle(Y, -(this.yaw ?? 0));
      r.updateWorldMatrix(true, true);
      H.parent.getWorldQuaternion(q2).invert().multiply(q1).toArray(N.q, i * 4);
      N.p.copy(H.parent.worldToLocal(v1)).sub(this.rest[i]);
      this.was.copy(r.position);
      this.A.copy(N);
      this.static = true;
      this.clip = null;
      this.clipName = null;
      this.poseName = null;
    }
    setLOD(n) {
      n = clamp2(n | 0, 0, 2);
      if (n === this.lod) return;
      this.lod = n;
      for (let i = 0; i < 3; i++) for (const m of this.levels[i]) m.visible = i === n && !m.userData.hide;
    }
    hideHead(on = true) {
      for (const m of this.skinned) {
        const g = m.name + (m.parent?.name || "");
        if (g.includes("_head")) {
          m.userData.hide = on;
          m.visible = !on && this.levels[this.lod].includes(m);
        }
      }
      return this;
    }
    dispose() {
      this.ragdoll(false);
      this.root.removeFromParent();
      for (const m of this.skinned) m.skeleton?.dispose?.();
      this.dead = true;
    }
    bonePos(n, out) {
      const b = this.bones[n];
      b.updateWorldMatrix(true, false);
      return out.setFromMatrixPosition(b.matrixWorld);
    }
    // ---- every drawn frame ----
    update(dt, now) {
      if (this.driven?.active || this.dead) return;
      this.life(dt, now);
      if (!this.dirty && this.static && this.fadeT >= this.fade && !this.breath && !this.sway && !this.lookAt && !this.eyeAt && !this.speaker && !this.twitch && !this.extra && !this.hasIK()) return;
      const N = this.now;
      if (this.clip) {
        if (this.clip.stride) {
          let d = this.was.distanceTo(this.root.position);
          this.was.copy(this.root.position);
          if (d > 1.5) d = 0;
          this.t += (d + this.rate * dt) * this.speed / (this.clip.stride * this.size);
        } else this.t += dt * this.speed;
        const L = this.clip.len || 1;
        if (!this.loop && this.t >= L) {
          this.t = L;
          if (!this.ended) {
            this.ended = true;
            const f = this.then || this.clip.then;
            this.then = null;
            if (typeof f === "string") {
              this.clip.fn(this, L, this.A);
              this.now.copy(this.A);
              this.play(f);
            } else f?.();
          }
        }
        this.A.clear();
        this.clip.fn(this, this.loop ? this.t : Math.min(this.t, L), this.A);
      }
      if (this.fadeT < this.fade) {
        this.fadeT += dt;
        const k = clamp2(this.fadeT / this.fade, 0, 1);
        N.copy(this.old).mix(this.A, k * k * (3 - 2 * k));
      } else N.copy(this.A);
      this.layers(dt, now, N);
      this.apply();
      if (this.extra?.chain) this.hang(dt);
      if (this.extra?.heap) this.heap();
      this.dirty = false;
    }
    hasIK() {
      const k = this.ik;
      return k.footL || k.footR || k.handL || k.handR;
    }
    life(dt, now) {
      const sp = this.speaker && ctx.sys.voice?.level?.(this.speaker), t = sp != null && this.speaker ? sp : this.jawT;
      if (t != null) {
        this.jawV += (t - this.jawV) * Math.min(1, dt * 18);
        this.dirty = true;
      }
      if (this.opts.blinks) {
        this.nextBlink -= dt;
        if (this.nextBlink < 0) {
          this.blink = 1;
          this.nextBlink = this.opts.blinks * (0.6 + 0.8 * Math.abs(Math.sin(now * 7.3 + this.seed)));
        }
        if (this.blink > 0) {
          this.blink = Math.max(0, this.blink - dt / 0.16);
          this.dirty = true;
        }
      }
    }
    layers(dt, now, N) {
      const s = this.seed;
      if (this.breath) {
        const b = Math.sin(now * 1.55 + s) * this.breath;
        N.add("chest", b * 1.3, 0, 0);
        N.add("spine", -b * 0.5, 0, 0);
        N.add("shoulderL", 0, 0, b * 1.2);
        N.add("shoulderR", 0, 0, -b * 1.2);
        N.add("neck", -b * 0.7, 0, 0);
      }
      if (this.sway) {
        const a = Math.sin(now * 0.61 + s) * this.sway, b = Math.sin(now * 0.43 + s * 2.1) * this.sway;
        N.add("spine", b * 0.7, a * 0.6, a);
        N.add("chest", -b * 0.4, 0, -a * 0.7);
        N.add("head", b * 0.5, 0, -a * 0.5);
      }
      if (this.twitch) {
        const n = Math.sin(now * 31 + s) * Math.sin(now * 17.3) * Math.sin(now * 2.1 + s) * this.twitch;
        N.add("head", n * 4, n * 7, n * 3);
        N.add("shoulderR", 0, 0, n * 4);
      }
      if (this.extra) this.alive(dt, now, N);
      const want = this.lookAt ? 1 : 0;
      this.lookK += (want - this.lookK) * Math.min(1, dt * 4);
      if (this.lookK > 0.01 && this._look) this.turnHead(this._look, this.lookK, dt, N);
    }
    alive(dt, now, N) {
      const X2 = this.extra, s = this.seed;
      for (let i = 0; i < X2.eels.length; i++) {
        const e = X2.eels[i], w = 1.1 + i * 37 % 10 * 0.13, f = i * 2.4 + s, burst = Math.max(0, Math.sin(now * 0.47 + i * 1.9 + s)) ** 3, a = 7 + burst * 20;
        for (let j = 0; j < e.length; j++) N.turn(e[j], Math.sin(now * w * 2 + f - j * 1.1) * a * 0.7 - (j ? 0 : 3), Math.sin(now * w + f * 1.7 - j) * a * 0.6, Math.sin(now * w * 1.6 + f - j * 1.3) * a);
      }
      for (let i = 0; i < X2.hair.length; i++) {
        const e = X2.hair[i];
        for (let j = 0; j < e.length; j++) N.turn(e[j], Math.sin(now * 0.52 + i * 1.3 - j * 0.8) * (5 + j * 4), Math.sin(now * 0.31 + i * 2.1 - j * 0.6) * 6, Math.sin(now * 0.43 + i * 1.7 - j * 0.9) * (6 + j * 4));
      }
      for (let i = 0; i < X2.fish.length; i++) {
        const t = now * (0.35 + i * 0.06) + i * 2.1, dart = Math.sin(t * 0.6 + i) ** 9 * 60;
        N.turn(X2.fish[i], Math.sin(t * 1.3) * 7, (t * 22 * (i % 2 ? -1 : 1) + dart) % 360, Math.sin(t * 9) * 3);
      }
    }
    hang(dt) {
      const C2 = this.extra.chain, b = C2.b[0];
      b.parent.updateWorldMatrix(true, false);
      v1.copy(b.position).applyMatrix4(b.parent.matrixWorld);
      if (!C2.on) {
        C2.last.copy(v1);
        C2.on = true;
      }
      v2.copy(v1).sub(C2.last);
      C2.last.copy(v1);
      if (dt > 1e-5) {
        v2.multiplyScalar(1 / dt);
        if (v2.lengthSq() > 400) v2.set(0, 0, 0);
        C2.acc.copy(v2).sub(C2.v).multiplyScalar(Math.min(1, dt * 6));
        C2.v.add(C2.acc);
        const k = 46, c = 3.2;
        v3.copy(C2.v).multiplyScalar(-0.16).sub(C2.tilt).multiplyScalar(k * dt);
        C2.rate.add(v3).multiplyScalar(Math.max(0, 1 - c * dt));
        C2.tilt.addScaledVector(C2.rate, dt);
        if (C2.tilt.lengthSq() > 9) C2.tilt.setLength(3);
      }
      v4.set(C2.tilt.x, -1, C2.tilt.z).normalize();
      v4.y = Math.min(v4.y, 0.6);
      q1.setFromUnitVectors(v5.set(0, -1, 0), v4);
      this.root.getWorldQuaternion(q2);
      q1.multiply(q2);
      b.parent.getWorldQuaternion(q3).invert();
      b.quaternion.copy(q3.multiply(q1));
      for (let i = 1; i < C2.b.length; i++) {
        e1.set(C2.rate.z * 1.6 * D2 * i, 0, -C2.rate.x * 1.6 * D2 * i);
        C2.b[i].quaternion.setFromEuler(e1);
      }
    }
    heap() {
      const B = this.bones, b = this.extra.heap;
      if (this.heapP === this.poseName && this.heapC === this.clipName) return;
      this.heapP = this.poseName;
      this.heapC = this.clipName;
      const sd = this.opts.seed;
      if (this.opts.jackets === false || this.opts.jackets == null && sd != null && (sd - 12) % 97) {
        b.scale.setScalar(1e-4);
        return;
      }
      this.root.updateWorldMatrix(true, true);
      v1.setFromMatrixPosition(B.thighL.matrixWorld);
      v2.setFromMatrixPosition(B.thighR.matrixWorld);
      this.root.worldToLocal(v1);
      this.root.worldToLocal(v2);
      v3.copy(v1).sub(v2).setY(0);
      if (v3.length() < 0.06) v3.set(-1, 0, 0);
      v3.normalize();
      v4.copy(v1).add(v2).multiplyScalar(0.5);
      b.position.set(v4.x + v3.x * 0.5, 0, v4.z + v3.z * 0.5);
      b.rotation.set(0, Math.atan2(-v3.x, -v3.z) + 0.3, 0);
    }
    turnHead(p, k, dt, N) {
      this.writeChain(N, "chest");
      const b = this.bones.neck;
      b.parent.updateWorldMatrix(true, false);
      v1.copy(b.position).applyMatrix4(b.parent.matrixWorld);
      v2.copy(p).sub(v1);
      b.parent.getWorldQuaternion(q1).invert();
      v2.applyQuaternion(q1);
      const yaw = clamp2(Math.atan2(-v2.x, -v2.z) / D2, -78, 78), pit = clamp2(Math.atan2(v2.y, Math.hypot(v2.x, v2.z)) / D2, -45, 50), r = Math.min(1, dt * 5) || 1;
      this.lookYaw += (yaw - this.lookYaw) * r;
      this.lookPitch += (pit - this.lookPitch) * r;
      const a = this.lookYaw * k, c = this.lookPitch * k;
      N.add("neck", c * 0.4, a * 0.45, 0);
      N.add("head", c * 0.6, a * 0.55, 0);
    }
    writeChain(N, upto) {
      let b = this.bones[upto];
      while (b && b.isBone) {
        const i = this.index[b.name];
        b.quaternion.fromArray(N.q, i * 4);
        b = b.parent;
      }
      this.bones.hips.position.copy(this.rest[this.index.hips]).add(N.p);
    }
    apply(raw = false) {
      const N = this.now, L = this.list;
      for (let i = 0; i < L.length; i++) L[i].quaternion.fromArray(N.q, i * 4);
      this.bones.hips.position.copy(this.rest[this.index.hips]).add(N.p);
      if (!raw) for (const s of LR2) {
        const a = s === "L" ? this.ik.footL : this.ik.footR, h = s === "L" ? this.ik.handL : this.ik.handR;
        if (a) this.solve(s, "thigh", "shin", "foot", a.p, a.k, -1);
        if (h) this.solve(s, "arm", "fore", "hand", h.p, h.k, 1);
      }
      if (this.bones.c0_1) this.bones.c0_1.position.y = this.rest[this.index.c0_1].y - N.lift * this.size;
      const jw = Math.max(N.jaw, this.jawT != null || this.speaker ? this.jawV : 0);
      if (this.bones.jaw) this.bones.jaw.quaternion.setFromAxisAngle(X, -jw * 24 * D2);
      if (this.speaker || this.jawT != null) {
        this.face("open", clamp2(this.jawV * 0.8, 0, 1));
        this.face("wide", clamp2(this.jawV * 1.6 - 0.9, 0, 0.6));
      }
      const shut = Math.max(clamp2(this.lidT ?? N.lids, -0.3, 1), this.blink > 0 ? Math.sin(this.blink * Math.PI) : 0);
      for (const s of LR2) {
        const l = this.bones[SIDE[s].lid];
        if (l) l.quaternion.setFromAxisAngle(X, -shut * 38 * D2);
      }
      let ex = N.eyeX, ey = N.eyeY;
      for (const s of LR2) {
        const b = this.bones[SIDE[s].eye];
        if (!b) continue;
        if (this.eyeAt) {
          b.parent.updateWorldMatrix(true, false);
          v1.copy(b.position).applyMatrix4(b.parent.matrixWorld);
          v2.copy(this._eye).sub(v1);
          b.parent.getWorldQuaternion(q1).invert();
          v2.applyQuaternion(q1);
          ey = clamp2(Math.atan2(-v2.x, -v2.z) / D2, -32, 32);
          ex = clamp2(Math.atan2(v2.y, Math.hypot(v2.x, v2.z)) / D2, -22, 20);
        }
        e1.set(ex * D2, ey * D2, 0, "YXZ");
        b.quaternion.setFromEuler(e1);
      }
      for (const m of this.skinned) if (m.visible) m.boundingSphere.center.copy(this.bones.hips.position);
    }
    // two-bone reach: puts the wrist or ankle at a world point, bending the elbow or knee the way it bends now
    solve(s, a, b, c, goal, k, dir) {
      const A = this.bones[SIDE[s][a]], B = this.bones[SIDE[s][b]], C2 = this.bones[SIDE[s][c]];
      A.parent.updateWorldMatrix(true, false);
      A.updateMatrixWorld(true);
      const la = B.position.length(), lb = C2.position.length();
      v1.setFromMatrixPosition(A.matrixWorld);
      v2.setFromMatrixPosition(B.matrixWorld);
      v3.setFromMatrixPosition(C2.matrixWorld);
      v4.copy(goal);
      if (k < 1) v4.lerpVectors(v3, goal, k);
      v4.sub(v1);
      const d = clamp2(v4.length(), Math.abs(la - lb) + 0.03, (la + lb) * 0.998);
      v4.normalize();
      C2.getWorldQuaternion(q3);
      const cosB = clamp2((la * la + lb * lb - d * d) / (2 * la * lb), -1, 1);
      B.quaternion.setFromAxisAngle(X, dir * (Math.PI - Math.acos(cosB)));
      A.updateMatrixWorld(true);
      v3.setFromMatrixPosition(C2.matrixWorld).sub(v1).normalize();
      q1.setFromUnitVectors(v3, v4);
      A.getWorldQuaternion(q2).premultiply(q1);
      A.parent.getWorldQuaternion(q1).invert();
      A.quaternion.copy(q1.multiply(q2));
      A.updateMatrixWorld(true);
      B.getWorldQuaternion(q1).invert();
      C2.quaternion.copy(q1.multiply(q3));
      C2.updateMatrixWorld(true);
    }
    // ---- lying on real ground ----
    // ground() rests the body on sand, rock or a floor. Pass a height, or a function (x, z) -> height, for anything else. Standing people get their feet put on it.
    ground(f) {
      const T = ctx.sys.terrain, r = this.root.position, h = T?.height ? (x, z) => T.height(x, z) : ctx.sys.sand?.inSand ? (x, z) => ctx.sys.sand.inSand(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z) : groundHeight;
      let g = typeof f === "function" ? f : typeof f === "number" ? () => f : h;
      if (f === void 0 && r.y - h(r.x, r.z) > 0.6) {
        const y = r.y;
        g = () => y;
      }
      if (this.cache.get(this.poseName)?.lying && this.static) return this.settle(g);
      r.y = g(r.x, r.z);
      this.dirty = true;
      return this;
    }
    // Moves and bends the body until chest, hips, head and limbs rest on ground(x, z). Call once after setting root position and yaw.
    settle(ground, { sink = 0.012, tilt = true } = {}) {
      const root = this.root;
      root.updateMatrixWorld(true);
      const S = this.samples ??= makeSamples(this);
      if (tilt) {
        const e = 0.55;
        v1.set(0, 0, 0).applyMatrix4(root.matrixWorld);
        const nx = ground(v1.x - e, v1.z) - ground(v1.x + e, v1.z), nz = ground(v1.x, v1.z - e) - ground(v1.x, v1.z + e);
        v2.set(nx, 2 * e, nz).normalize();
        const yaw = this.yaw ?? 0;
        q1.setFromUnitVectors(Y, v2);
        root.quaternion.setFromAxisAngle(Y, -yaw).premultiply(q1);
      }
      const A = this.A, low = (names) => {
        root.updateMatrixWorld(true);
        let m = 9;
        for (const n of names) for (const p of S[n] || []) {
          v1.copy(p).applyMatrix4(this.bones[n].matrixWorld);
          const c = v1.y - ground(v1.x, v1.z);
          if (c < m) m = c;
        }
        return m;
      };
      const put = () => {
        this.now.copy(A);
        this.apply();
      };
      put();
      const core = CORE;
      for (let it = 0; it < 3; it++) {
        const c = low(core);
        root.position.y -= c + sink;
        put();
      }
      const limb = (joint, names, max3 = 60) => {
        let used = 0;
        for (let it = 0; it < 5; it++) {
          const c = low(names);
          if (Math.abs(c + sink * 0.5) < 6e-3) break;
          const b = this.bones[joint], i = this.index[joint];
          root.updateMatrixWorld(true);
          v1.setFromMatrixPosition(b.matrixWorld);
          v2.set(0, 0, 0);
          let n = 0;
          for (const nm of names) for (const p of S[nm] || []) {
            v3.copy(p).applyMatrix4(this.bones[nm].matrixWorld);
            v2.add(v3);
            n++;
          }
          if (!n) return;
          v2.multiplyScalar(1 / n).sub(v1);
          const len = Math.hypot(v2.x, v2.z);
          if (len < 0.03) return;
          let ang = clamp2(-(c + sink * 0.5) / (len * 1.5), -0.5, 0.5);
          ang = clamp2(used + ang, -max3 * D2, max3 * D2) - used;
          if (Math.abs(ang) < 2e-3) return;
          used += ang;
          v3.set(-v2.z, 0, v2.x).normalize();
          q1.setFromAxisAngle(v3, ang);
          b.getWorldQuaternion(q2).premultiply(q1);
          b.parent.getWorldQuaternion(q3).invert();
          q3.multiply(q2).toArray(A.q, i * 4);
          put();
        }
      };
      const L = this.settleMap || DEFAULT_LIMBS;
      for (const [j, n, max3] of L) limb(j, n, max3);
      if (this.extra?.heap) this.heap();
      this.dirty = true;
      return this;
    }
  };
}

// js/actors/humans-tangle.js
var TANGLE_MEN = ["sailor1", "sailor2", "sailor4", "sailor6", "sailor3"];
function createTangle(ctx, mats, make) {
  const { THREE } = ctx, R = 0.82;
  let net = null;
  const PLACE = [[[-0.26, -0.12, -0.16], [18, 24, 62]], [[0.27, 0.1, -0.1], [-14, -58, -76]], [[-0.05, 0.24, 0.14], [64, 168, 20]], [[0.08, -0.26, 0.18], [-52, 118, -24]], [[0.02, 0.02, -0.3], [30, -12, 176]]];
  function makeNet() {
    const pos = [], nor = [], col = [], idx = [], rnd = ctx.rng.fork?.("net") ?? ctx.rng, V = THREE.Vector3, p = [], sides = 4, base = new THREE.Color(0.085, 0.095, 0.075), at = (u, v, out) => {
      const y = Math.cos(v), r = Math.sin(v), b2 = 1 + 0.09 * Math.sin(u * 3 + v * 2.3) + 0.08 * Math.sin(u * 5 - v * 4.1 + 1) + 0.05 * Math.sin(u * 2 + v * 7);
      return out.set(Math.cos(u) * r * 1.02, y * 0.96, Math.sin(u) * r * 1.02).multiplyScalar(R * 1.13 * b2);
    };
    const t = new V(), a = new V(), b = new V(), rope = (pts, rad) => {
      const o = pos.length / 3;
      for (let i = 0; i < pts.length; i++) {
        t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
        a.copy(pts[i]).normalize();
        b.crossVectors(t, a).normalize();
        a.crossVectors(b, t);
        const c = 0.55 + 0.75 * Math.abs(Math.sin(i * 1.7 + o));
        for (let k = 0; k < sides; k++) {
          const f = k / sides * 6.283, x = Math.cos(f), y = Math.sin(f);
          pos.push(pts[i].x + (b.x * x + a.x * y) * rad, pts[i].y + (b.y * x + a.y * y) * rad, pts[i].z + (b.z * x + a.z * y) * rad);
          nor.push(b.x * x + a.x * y, b.y * x + a.y * y, b.z * x + a.z * y);
          col.push(base.r * c, base.g * c, base.b * c, 0.8);
          if (i) {
            const q = o + i * sides + k, n = o + i * sides + (k + 1) % sides;
            idx.push(q - sides, n - sides, n, q - sides, n, q);
          }
        }
      }
    };
    for (const dir of [-1, 1]) for (let i = 0; i < 17; i++) {
      const pts = [];
      for (let j = 0; j <= 30; j++) {
        const v = 0.16 + j / 30 * (Math.PI - 0.32);
        pts.push(at(i / 17 * 6.2832 + dir * v * 1.25, v, new V()));
      }
      rope(pts, 42e-4);
    }
    for (let i = 0; i < 2; i++) {
      const pts = [];
      for (let j = 0; j <= 48; j++) {
        const u = j / 48 * 6.2832;
        pts.push(at(u, 1.15 + i * 0.9 + Math.sin(u * 2 + i) * 0.35, new V()).multiplyScalar(1.01));
      }
      rope(pts, 0.01);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setIndex(idx);
    return g;
  }
  return class Tangle {
    constructor(o = {}) {
      this.name = "tangle";
      this.root = new THREE.Group();
      this.root.name = "tangle";
      this.root.userData.human = this;
      this.ball = new THREE.Group();
      this.ball.position.y = R * 0.97;
      this.root.add(this.ball);
      this.size = 1;
      this.men = [];
      this.skinned = [];
      this.seed = o.seed ?? 3;
      this.ready = true;
      this.angle = 0;
      this.was = new THREE.Vector3();
      this.extra = null;
      this.q = new THREE.Quaternion();
      this.ax = new THREE.Vector3(1, 0, 0);
      this.opts = o;
      const e = new THREE.Euler(), up = new THREE.Vector3();
      TANGLE_MEN.forEach((n, i) => {
        const h = make(n, { lod: 1, seed: this.seed * 13 + i * 7.31, lids: 0.02, twitch: 0.5 });
        if (!h) return;
        const [c, a] = PLACE[i];
        h.root.quaternion.setFromEuler(e.set(a[0] * Math.PI / 180, a[1] * Math.PI / 180, a[2] * Math.PI / 180, "YXZ"));
        up.set(0, h.hipY, 0).applyQuaternion(h.root.quaternion);
        h.root.position.set(c[0], c[1], c[2]).sub(up);
        this.ball.add(h.root);
        this.men.push(h);
        this.skinned.push(...h.skinned);
      });
      net ??= makeNet();
      this.net = new THREE.Mesh(net, mats.get("cloth"));
      this.net.name = "net";
      this.net.castShadow = this.net.receiveShadow = true;
      this.ball.add(this.net);
      this.bones = this.men[0]?.bones ?? {};
      this.play("tangle_reach", { fade: 0 });
      this.setLOD(o.lod ?? 1);
    }
    play(c, o) {
      this.clipName = c;
      for (const h of this.men) h.play(c, o);
      return this;
    }
    pose() {
      return this;
    }
    look(p) {
      this.men[0]?.look(p);
      return this;
    }
    eyes(p) {
      for (const h of this.men) h.eyes(p);
      return this;
    }
    jaw(v) {
      for (const h of this.men) h.jaw(v);
      return this;
    }
    lids() {
      return this;
    }
    face() {
      return this;
    }
    reach() {
      return this;
    }
    plant() {
      return this;
    }
    ragdoll() {
      return null;
    }
    hideHead() {
      return this;
    }
    ground() {
      return this;
    }
    setLOD(n) {
      this.lod = n;
      for (const h of this.men) h.setLOD(Math.max(1, n));
    }
    bonePos(n, out) {
      return this.men[0].bonePos(n, out);
    }
    dispose() {
      for (const h of this.men) h.dispose();
      this.root.removeFromParent();
      this.dead = true;
    }
    update(dt, now) {
      const d = this.was.distanceTo(this.root.position);
      this.was.copy(this.root.position);
      if (d < 1.5 && this.clipName === "tangle_roll") this.angle -= d / R;
      this.q.setFromAxisAngle(this.ax, this.angle);
      this.ball.quaternion.slerp(this.q, Math.min(1, dt * 9));
      const b = Math.sin(now * 2.3 + this.seed) * 0.5 + Math.sin(now * 3.9) * 0.5;
      this.ball.position.y = R * (0.97 + b * 0.012);
      this.net.scale.set(1 - b * 0.012, 1 + b * 0.016, 1 - b * 0.01);
      for (const h of this.men) {
        h.rate = this.clipName === "tangle_roll" ? d / Math.max(dt, 1e-4) + 0.4 : 0;
        h.update(dt, now);
      }
    }
  };
}

// js/actors/humans-cat.js
var D3 = Math.PI / 180;
var { sin: sin2, cos: cos2, max: max2, min: min2, sqrt: sqrt2, acos: acos2, atan2: atan22, hypot, PI: PI2 } = Math;
var TAU2 = PI2 * 2;
var clamp3 = (x, a, b) => x < a ? a : x > b ? b : x;
var mix2 = (a, b, t) => a + (b - a) * t;
var LR3 = ["L", "R"];
var TAIL = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => "tail" + i);
var LEGS = [["shL", "elL", "wrL", "paL", -1, 0.25], ["shR", "elR", "wrR", "paR", -1, 0.75], ["hiL", "knL", "hoL", "foL", 1, 0], ["hiR", "knR", "hoR", "foR", 1, 0.5]];
function createCatClass(ctx, mats) {
  const { THREE } = ctx, e1 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();
  return class Cat {
    constructor(name, gltf, o = {}) {
      this.name = name;
      this.opts = o;
      this.root = ctx.assets.clone(gltf.scene.children.length === 1 ? gltf.scene.children[0] : gltf.scene);
      this.root.name = name;
      this.root.userData.human = this;
      this.bones = {};
      this.list = [];
      this.index = {};
      this.skinned = [];
      this.levels = [[], [], []];
      this.size = 1;
      this.seed = o.seed ?? 5;
      this.root.traverse((n2) => {
        if (n2.isBone) {
          this.bones[n2.name] = n2;
          this.index[n2.name] = this.list.length;
          this.list.push(n2);
        }
        if (n2.isSkinnedMesh) {
          n2.material = mats.get(n2.material.name);
          this.levels[n2.userData.lod ?? 0].push(n2);
          this.skinned.push(n2);
          n2.castShadow = n2.material.name !== "eye";
          n2.receiveShadow = true;
          n2.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 0.7);
          n2.boundingBox = new THREE.Box3(new THREE.Vector3(-0.7, -0.1, -0.7), new THREE.Vector3(0.7, 0.8, 0.7));
        }
      });
      const n = this.list.length;
      this.rest = this.list.map((b) => b.position.clone());
      this.par = this.list.map((b) => b.parent.isBone ? this.index[b.parent.name] : -1);
      this.a = new Float32Array(n * 3 + 2);
      this.b = new Float32Array(n * 3 + 2);
      this.pitch = new Float32Array(n);
      this.W = this.rest.map((p) => p.clone());
      for (let i = 0; i < n; i++) if (this.par[i] >= 0) this.W[i].add(this.W[this.par[i]]);
      this.legs = LEGS.map((l) => ({ i: l.slice(0, 4).map((k) => this.index[k]), s: l[4], ph: l[5] }));
      this.t = 0;
      this.was = new THREE.Vector3();
      this.fade = 1;
      this.fadeT = 1;
      this.clip = "sit";
      this.target = null;
      this.lookYaw = this.lookPitch = 0;
      this.blink = 0;
      this.next = 4;
      this.shut = 0;
      this.mouth = 0;
      this.flick = 0;
      this.rate = 0;
      this.extra = null;
      this.ready = true;
      this.setLOD(o.lod ?? 0);
      this.play("sit", { fade: 0 });
      this.update(0, 0);
    }
    play(c, { fade = 0.4, rate = 0 } = {}) {
      this.rate = rate;
      if (c === this.clip && fade) return this;
      this.b.set(this.a);
      this.clip = c;
      this.fade = fade;
      this.fadeT = 0;
      return this;
    }
    pose(c, fade = 0) {
      return this.play(c, { fade });
    }
    look(p) {
      this.target = p ? (this._t ??= new THREE.Vector3()).copy(p) : null;
      return this;
    }
    eyes(p) {
      return this.look(p);
    }
    lids(v) {
      this.shut = v ?? 0;
      return this;
    }
    jaw(v) {
      this.mouth = v || 0;
      return this;
    }
    hiss() {
      this.play("arch", { fade: 0.12 });
      this.mouth = 1;
      return this;
    }
    face() {
      return this;
    }
    reach() {
      return this;
    }
    plant() {
      return this;
    }
    ragdoll() {
      return null;
    }
    hideHead() {
      return this;
    }
    ground(f) {
      if (typeof f === "number") this.root.position.y = f;
      return this;
    }
    setLOD(n) {
      this.lod = clamp3(n | 0, 0, 2);
      for (let i = 0; i < 3; i++) for (const m of this.levels[i]) m.visible = i === this.lod;
    }
    dispose() {
      this.root.removeFromParent();
      for (const m of this.skinned) m.skeleton?.dispose?.();
      this.dead = true;
    }
    bonePos(n, out) {
      const b = this.bones[n];
      b.updateWorldMatrix(true, false);
      return out.setFromMatrixPosition(b.matrixWorld);
    }
    // turns in degrees. pitch keeps the running total down the chain, so legs can be aimed at real directions
    set(n, x, y = 0, z = 0) {
      const i = typeof n === "number" ? n : this.index[n], a = this.a;
      a[i * 3] = x;
      a[i * 3 + 1] = y;
      a[i * 3 + 2] = z;
      this.pitch[i] = x + (this.par[i] >= 0 ? this.pitch[this.par[i]] : 0);
    }
    aim(i, to, rest) {
      const p = this.par[i];
      this.set(i, to - rest - (p >= 0 ? this.pitch[p] : 0));
    }
    angle(i, j) {
      const a = this.W[i], b = this.W[j];
      return atan22(-(b.z - a.z), -(b.y - a.y)) / D3;
    }
    leg(l, dz, dy, toe = 0) {
      const [A, B, C2, E] = l.i, W = this.W, n = this.list.length * 3, hp = this.hipAt(A), a = hypot(W[B].y - W[A].y, W[B].z - W[A].z), b = hypot(W[C2].y - W[B].y, W[C2].z - W[B].z), y = W[C2].y + dy - hp.y, z = W[C2].z - dz - hp.z, d = clamp3(hypot(y, z), Math.abs(a - b) + 4e-3, (a + b) * 0.998), th = atan22(-z, -y), k1 = acos2(clamp3((a * a + d * d - b * b) / (2 * a * d), -1, 1)), k2 = acos2(clamp3((a * a + b * b - d * d) / (2 * a * b), -1, 1)), f = th + l.s * k1;
      this.aim(A, f / D3, this.angle(A, B));
      this.aim(B, (f - l.s * (PI2 - k2)) / D3, this.angle(B, C2));
      this.aim(C2, this.angle(C2, E) + toe, this.angle(C2, E));
    }
    hipAt(i) {
      const p = this.par[i], o = v1.set(0, 0, 0), chain = this._c ??= [];
      chain.length = 0;
      for (let k = i; k >= 0; k = this.par[k]) chain.push(k);
      for (let j = chain.length - 1; j >= 0; j--) {
        const k = chain[j], r = this.rest[k], t = (this.par[k] >= 0 ? this.pitch[this.par[k]] : 0) * D3;
        o.y += r.y * cos2(t) - r.z * sin2(t);
        o.z += r.y * sin2(t) + r.z * cos2(t);
        if (j === chain.length - 1) o.y += this.a[this.list.length * 3];
      }
      return o;
    }
    tail(t, amp, up, curl) {
      for (let j = 1; j < 9; j++) this.set(TAIL[j], j === 1 ? up : curl, sin2(t * 1.1 - j * 0.7) * amp, 0);
    }
    write(t, now) {
      const L = this.list.length * 3, c = this.clip, A = this.a;
      A.fill(0);
      this.pitch.fill(0);
      const br = sin2(now * 2.1) * 0.8;
      if (c === "sit" || c === "groom") {
        A[L] = -0.157;
        this.set("hips", 43);
        this.set("spine", 6 + br * 0.4);
        this.set("chest", -9);
        this.set("neck", -8);
        this.set("head", -33);
        for (const l of this.legs) if (l.s < 0) this.leg(l, -0.022, 0);
        else {
          const [h, k, o, f] = l.i;
          this.aim(h, 74, this.angle(h, k));
          this.aim(k, -66, this.angle(k, o));
          this.aim(o, 84, this.angle(o, f));
        }
        this.tail(now * 0.6, 9, -62, 5);
        if (c === "groom") {
          this.leg(this.legs[0], 0.07, 0.15 + sin2(now * 5) * 8e-3, 50);
          this.set("head", -50 + sin2(now * 5) * 6, 10, 0);
        }
      } else if (c === "loaf" || c === "sleep") {
        A[L] = -0.145;
        this.set("hips", 3 + br * 0.5);
        this.set("spine", -2);
        for (const l of this.legs) {
          const [h, k, o, f] = l.i;
          if (l.s < 0) {
            this.aim(h, 40, this.angle(h, k));
            this.aim(k, 82, this.angle(k, o));
            this.aim(o, 88, this.angle(o, f));
          } else {
            this.aim(h, 80, this.angle(h, k));
            this.aim(k, -80, this.angle(k, o));
            this.aim(o, 86, this.angle(o, f));
          }
        }
        this.set("neck", c === "sleep" ? -40 : -4);
        this.set("head", c === "sleep" ? 6 : 0);
        this.tail(now * 0.3, 4, 12, 4);
        for (let j = 1; j < 9; j++) A[this.index[TAIL[j]] * 3 + 1] = 17;
      } else if (c === "arch") {
        A[L] = 0.012;
        this.set("hips", -20);
        this.set("spine", 30);
        this.set("chest", -34);
        this.set("neck", -6);
        this.set("head", 22);
        for (const l of this.legs) this.leg(l, l.s < 0 ? -0.03 : 0.035, 0);
        this.tail(now * 4, 3, 74, 7);
        this.set("earL", -50);
        this.set("earR", -50);
      } else if (c === "walk" || c === "run") {
        const run = c === "run", half = run ? 0.12 : 0.068, duty = run ? 0.45 : 0.66, lift = run ? 0.05 : 0.026;
        A[L] = -6e-3 + sin2(t * TAU2 * 2) * 3e-3;
        this.set("hips", run ? sin2(t * TAU2) * 7 : 0, cos2(t * TAU2) * 4, sin2(t * TAU2) * 2);
        this.set("spine", run ? -sin2(t * TAU2) * 9 : 0, -cos2(t * TAU2) * 4);
        this.set("chest", 0, -cos2(t * TAU2) * 2);
        this.set("neck", -10, 0);
        this.set("head", 9 + sin2(t * TAU2 * 2 + 1) * 1.5);
        for (const l of this.legs) {
          let u = t + (run ? (l.s > 0 ? 0 : 0.5) + l.ph * 0.2 : l.ph);
          u -= Math.floor(u);
          if (u < duty) this.leg(l, mix2(half, -half, u / duty), 0, -14 * max2(0, u / duty - 0.7) / 0.3);
          else {
            const q = (u - duty) / (1 - duty), e = q * q * (3 - 2 * q);
            this.leg(l, mix2(-half, half, e), sin2(q * PI2) * lift, mix2(-40, 10, e));
          }
        }
        this.tail(t * TAU2 * 0.5, 7, 28, -6);
      } else {
        for (const l of this.legs) this.leg(l, 0, 0);
        this.set("chest", br * 0.3);
        this.tail(now * 0.7, 8, 30, -7);
      }
    }
    update(dt, now) {
      const d = this.was.distanceTo(this.root.position);
      this.was.copy(this.root.position);
      this.t += ((d < 1 ? d : 0) + this.rate * dt) / (this.clip === "run" ? 0.53 : 0.206);
      this.write(this.t, now);
      const n = this.list.length, A = this.a, k = this.fadeT < this.fade ? (this.fadeT += dt, clamp3(this.fadeT / this.fade, 0, 1)) : 1;
      if (this.target) {
        const b = this.bones.head;
        b.updateWorldMatrix(true, false);
        v1.setFromMatrixPosition(b.matrixWorld);
        v2.copy(this.target).sub(v1);
        this.root.getWorldQuaternion(q1).invert();
        v2.applyQuaternion(q1);
        const y = clamp3(atan22(-v2.x, -v2.z) / D3, -85, 85), p = clamp3(atan22(v2.y, hypot(v2.x, v2.z)) / D3, -40, 45), r = min2(1, dt * 7);
        this.lookYaw += (y - this.lookYaw) * r;
        this.lookPitch += (p - this.lookPitch) * r;
      } else {
        this.lookYaw *= 1 - min2(1, dt * 3);
        this.lookPitch *= 1 - min2(1, dt * 3);
      }
      const h = this.index.head * 3, m = this.index.neck * 3;
      A[h] += this.lookPitch * 0.6;
      A[m] += this.lookPitch * 0.4;
      A[h + 1] += this.lookYaw * 0.6;
      A[m + 1] += this.lookYaw * 0.4;
      A[this.index.jaw * 3] = -this.mouth * 26;
      this.flick = sin2(now * 0.9 + this.seed) * sin2(now * 7.1) > 0.86 ? 1 : this.flick * 0.8;
      A[this.index.earR * 3 + 1] += this.flick * 24;
      this.next -= dt;
      if (this.next < 0) {
        this.blink = 1;
        this.next = 3.5 + 3 * Math.abs(sin2(now * 3.3));
      }
      this.blink = max2(0, this.blink - dt / 0.3);
      const open = clamp3(1 - max2(this.shut, this.clip === "sleep" ? 1 : 0, sin2(this.blink * PI2)), 0.06, 1);
      for (const s of LR3) {
        const b = this.bones[s === "L" ? "eyeL" : "eyeR"], i = this.index[b.name];
        b.scale.set(0.92, 0.6 * open, 0.92);
        A[i * 3 + 2] = s === "L" ? -14 : 14;
      }
      if (k < 1) {
        const e = k * k * (3 - 2 * k), B = this.b;
        for (let i = 0; i < A.length; i++) A[i] = B[i] + (A[i] - B[i]) * e;
      }
      for (let i = 0; i < n; i++) this.list[i].quaternion.setFromEuler(e1.set(A[i * 3] * D3, A[i * 3 + 1] * D3, A[i * 3 + 2] * D3, "YXZ"));
      this.list[this.index.hips].position.y = this.rest[this.index.hips].y + A[n * 3];
    }
  };
}

// js/actors/humans.js
var LIVING = { breath: 0.8, sway: 0.7, blinks: 3.6, lids: 0.1 };
var WHO = {
  pell: { ...LIVING, speaker: "pell" },
  silas: { breath: 0.35, sway: 0.25, blinks: 41, lids: -0.08, speaker: "silas" },
  june: { sway: 0.5, lids: 0.08, speaker: "june" },
  annie: { sway: 0.3, lids: 0.05, speaker: "annie" },
  passenger: { sway: 0.08, lids: 0.02, speaker: "passenger", dry: true, skin: "live_dry" },
  crowe: { breath: 0.5, sway: 0.3, lids: 0.2, speaker: "crowe" },
  climber: { idle: "limp", twitch: 0.35, sway: 0.6 },
  diver: { idle: "limp", sway: 1 },
  bloated: { idle: "limp", sway: 1.2 },
  hermit: { idle: "limp" },
  tangle: { idle: "limp" }
};
var FIRST = ["joss", "keeper"];
var LATER = ["pell", "maud", "annie", "sailor1", "sailor2", "sailor3", "sailor4", "sailor5", "sailor6", "climber", "silas", "june", "passenger", "bloated", "hermit", "crowe", "diver", "tangle", "wick"];
function create(ctx) {
  const mats = createHumanMaterials(ctx), Human = createHumanClass(ctx, mats), models = /* @__PURE__ */ new Map(), live = [], one = (n, o) => {
    const g = models.get(n)?.g;
    return g ? new (n === "wick" ? Cat : Human)(n, g, o) : null;
  }, Cat = createCatClass(ctx, mats), Tangle = createTangle(ctx, mats, one);
  const api = {
    mats,
    live,
    POSES,
    CLIPS,
    async init() {
      if (!ctx.renderer) return;
      await api.load(FIRST);
      if (!ctx.flags.only) (async () => {
        for (const n of LATER) await api.load(n);
      })();
    },
    async load(names) {
      await Promise.all([].concat(names).flatMap((n) => n === "tangle" ? TANGLE_MEN : n).map((n) => {
        let p = models.get(n);
        if (!p) {
          const e = { g: null };
          p = e.wait = ctx.assets.model(n).then((g) => {
            e.g = g;
          }, () => {
          });
          models.set(n, e);
        }
        return p.wait || p;
      }));
    },
    has: (n) => n === "tangle" ? TANGLE_MEN.some((m) => models.get(m)?.g) : !!models.get(n)?.g,
    spawn(name, { pos, yaw = 0, lod, ...o } = {}) {
      if (!api.has(name)) return null;
      const h = name === "tangle" ? new Tangle({ lod: lod ?? 1, ...o }) : one(name, { ...WHO[name], lod: lod ?? 0, ...o });
      h.autoLOD = lod === void 0;
      h.speaker = o.speaker ?? WHO[name]?.speaker ?? null;
      h.twitch = o.twitch ?? WHO[name]?.twitch ?? 0;
      if (pos) h.root.position.copy(pos);
      h.yaw = yaw;
      h.root.rotation.y = -yaw;
      h.was.copy(h.root.position);
      ctx.scene.add(h.root);
      if (o.lying) h.pose("drowned");
      live.push(h);
      return h;
    },
    // near people move every frame, those past 12 m at 30 Hz, past 25 m at 15 Hz
    update(dt) {
      const now = ctx.time.now, c = ctx.camera?.position;
      for (let i = live.length - 1; i >= 0; i--) {
        const h = live[i];
        if (h.dead) {
          live.splice(i, 1);
          continue;
        }
        if (!h.root.visible) continue;
        h.wait = (h.wait || 0) + dt;
        const d = c ? c.distanceTo(h.root.position) : 0;
        if (h.autoLOD) h.setLOD(d < 6 ? 0 : d < 20 ? 1 : 2);
        if (h.wait + 1e-4 < (d < 12 ? 0 : d < 25 ? 0.033 : 0.066)) continue;
        h.update(h.wait, now);
        h.wait = 0;
      }
    }
  };
  return api;
}
export {
  create as default
};
