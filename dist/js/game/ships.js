import {
  FAKE,
  ON_LIST,
  REAL,
  ROAD,
  RULES,
  SHIP_PLAN,
  tellsFor
} from "../core/part-XP4RZKFZ.js";
import {
  PAY
} from "../core/part-VIKSDVXI.js";
import {
  anchorPos,
  makeSpots
} from "../core/part-KDRHLFE6.js";
import {
  coast
} from "../core/part-XLOGB446.js";
import {
  LAMP_Y,
  PLACES
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/game/ships-view.js
var MAX = 72;
var SLOTS = 3;
var D = Math.PI / 180;
var ARC = { port: [-112.5, 0], star: [0, 112.5], mast: [-112.5, 112.5], mast2: [-112.5, 112.5], stern: [112.5, 247.5] };
var RED = [1, 0.085, 0.055];
var GREEN = [0.05, 0.78, 0.3];
var WHITE = [0.86, 0.95, 0.92];
var DECK = [0.62, 0.84, 0.88];
var KIND = { port: { c: RED, k: 5, m: 1.5 }, star: { c: GREEN, k: 5, m: 1.5 }, mast: { c: WHITE, k: 7, m: 1.7 }, mast2: { c: WHITE, k: 7, m: 1.7 }, stern: { c: WHITE, k: 4.5, m: 1.4 }, deck1: { c: DECK, k: 5.5, m: 2.3 }, deck2: { c: DECK, k: 5.5, m: 2.3 } };
function makeView(ctx, api) {
  const T = ctx.THREE, S = ctx.state, v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, "YXZ"), m4 = new T.Matrix4(), one = new T.Vector3(1, 1, 1), models = {}, slots = [];
  let tex, buoys, buoyLamp = new T.Vector3(0, 4.45, 0), pts, pos, tint, form, n = 0, fog = null, time = 0;
  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function steel() {
    const glow = { value: new T.Color(0, 0, 0) }, m = new T.MeshStandardMaterial({ name: "ship", map: tex.col, normalMap: tex.nrm, roughnessMap: tex.orm, metalnessMap: tex.orm, metalness: 1, roughness: 1, vertexColors: true, alphaHash: true, normalScale: new T.Vector2(1, -1) });
    m.userData.glow = glow;
    m.customProgramCacheKey = () => "dt-ship";
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = glow;
      sh.fragmentShader = "uniform vec3 uGlow;\n" + sh.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vColor.r;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vColor.g * uGlow;");
    };
    return m;
  }
  function pointsMesh() {
    const g = new T.BufferGeometry(), dyn = (k, s) => {
      const a = new T.BufferAttribute(new Float32Array(MAX * s), s);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(k, a);
      return a;
    };
    pos = dyn("position", 3);
    tint = dyn("tint", 3);
    form = dyn("form", 2);
    g.setDrawRange(0, 0);
    const mat = new T.ShaderMaterial({
      uniforms: { uScale: { value: 300 }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
      // form: x = width in metres, y = 0 a lamp, 1 a streak on the water. Points are drawn a little nearer than they are, so their own lamp box does not cut them.
      vertexShader: `attribute vec3 tint; attribute vec2 form; uniform float uScale; varying vec3 vT; varying vec2 vF;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); float d = max(-mv.z, .5), px = form.x * uScale / d; vT = tint; vF = vec2(form.y, position.x + position.z); gl_PointSize = clamp(px, 10., 200.); mv.xyz *= max(.5, 1. - (form.y > .5 ? 4. : .7) / d); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; varying vec3 vT; varying vec2 vF;
        float h(float n){ return fract(sin(n * 78.233) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
        void main(){ vec2 p = gl_PointCoord * 2. - 1.; float a;
          if (vF.x < .5) { float r2 = dot(p, p); a = exp(-r2 * 24.) + .1 * exp(-r2 * 6.) + .018 * max(0., 1. - r2); a *= max(0., 1. - r2); }
          else { float y = p.y, wob = (n1(y * 9. + uTime * 1.3 + vF.y) - .5) * .22, x = (p.x - wob) / (.05 + .09 * (y * .5 + .5)); float gaps = smoothstep(.3, .75, n1(y * 17. - uTime * 2.1 + vF.y * 3.)); a = exp(-x * x) * gaps * (1. - abs(y)) * (1. - abs(y)); }
          gl_FragColor = vec4(vT * a, 1.); }`
    });
    pts = new T.Points(g, mat);
    pts.name = "ship lights";
    pts.frustumCulled = false;
    pts.renderOrder = 6;
    ctx.scene.add(pts);
  }
  const clearTo = (y, d) => fog ? fog.fogBetween(ctx.camera.position.y, y, d) : 1;
  function put(x, y, z, c, k, size) {
    if (n + 2 > MAX || k <= 3e-3) return;
    const C = ctx.camera.position, d = Math.hypot(x - C.x, y - C.y, z - C.z), t = clearTo(y, d), lost = 1 - Math.min(1, t * 12), a = k * Math.max(Math.pow(t, 0.42) / (1 + d * d / 9e4), lost * 0.016 * Math.max(0, 1 - d / 300)), spread = size * (1 + (1 - t) * 2.2 + lost * 3.5) * (1 + d / 260);
    pos.setXYZ(n, x, y, z);
    tint.setXYZ(n, c[0] * a, c[1] * a, c[2] * a);
    form.setXY(n, spread, 0);
    n++;
    const f = C.y / (C.y + y), rx = C.x + (x - C.x) * f, rz = C.z + (z - C.z) * f;
    if (C.y < 1 || coast(rx, rz) > -3) return;
    const r = a * 0.3 * Math.pow(t, 0.3) / (1 + (S.weather.waveH || 0) * 0.5), l = Math.min(46, Math.hypot(rx - C.x, rz - C.z) * 0.13 + 2);
    pos.setXYZ(n, rx, 0.5 + (S.weather.waveH || 0) * 0.5, rz);
    tint.setXYZ(n, c[0] * r, c[1] * r, c[2] * r);
    form.setXY(n, l, 1);
    n++;
  }
  return {
    get count() {
      return n;
    },
    async init() {
      try {
        fog = await import("../render/render-fog.js");
      } catch {
        fog = null;
      }
      const get = (k, srgb) => {
        const t = ctx.assets.texture("ship_" + k, { srgb });
        t.flipY = false;
        return t;
      };
      tex = { col: get("col", true), nrm: get("nrm"), orm: get("orm") };
      const names = ["trawler", "coaster", "ghost", "buoy"], got = await Promise.all(names.map((k) => ctx.assets.model("ship_" + k)));
      names.forEach((k, i) => {
        if (!got[i]) return;
        const M = models[k] = { lamps: {}, hull: null, glass: null, len: 1 };
        got[i].scene.updateMatrixWorld(true);
        got[i].scene.traverse((o) => {
          if (o.isMesh) {
            const g = o.geometry;
            if (/lit/.test(o.material.name)) M.glass = g;
            else {
              M.hull = g;
              g.computeBoundingBox();
              M.len = g.boundingBox.max.z - g.boundingBox.min.z;
            }
          } else if (o.name.startsWith("L_")) M.lamps[o.name.slice(2)] = o.getWorldPosition(new T.Vector3());
        });
      });
      for (let i = 0; i < SLOTS; i++) {
        const mat = steel(), glass = new T.MeshStandardMaterial({ name: "ship window", color: 725008, roughness: 0.1, emissive: 12899016, emissiveIntensity: 1, alphaHash: true }), root = new T.Group(), hull = new T.Mesh(new T.BufferGeometry(), mat), win = new T.Mesh(new T.BufferGeometry(), glass);
        hull.castShadow = hull.receiveShadow = true;
        root.add(hull, win);
        root.visible = false;
        root.name = "ship " + i;
        ctx.scene.add(root);
        slots.push({ root, hull, win, mat, glass, ship: null, M: null, swap: false, power: 1 });
      }
      if (models.buoy) {
        buoys = new T.InstancedMesh(models.buoy.hull, steel(), ROAD.marks.length);
        buoys.name = "buoys";
        buoys.castShadow = buoys.receiveShadow = true;
        buoys.frustumCulled = false;
        ctx.scene.add(buoys);
        if (models.buoy.lamps.lamp) buoyLamp = models.buoy.lamps.lamp;
      }
      const any = models.trawler || models.coaster || models.ghost;
      if (any) for (const s of slots) {
        s.hull.geometry = any.hull;
        if (any.glass) s.win.geometry = any.glass;
        s.root.position.set(0, -400, 0);
        s.root.visible = true;
      }
      pointsMesh();
    },
    add(ship) {
      const M = models[ship.model] || models.coaster || models.trawler, s = slots.find((o) => !o.ship);
      if (!M || !s) return;
      s.ship = ship;
      s.M = M;
      s.hull.geometry = M.hull;
      s.win.visible = !!M.glass;
      if (M.glass) s.win.geometry = M.glass;
      s.root.scale.setScalar(ship.len / M.len);
      s.root.visible = true;
      s.swap = ship.tells.includes("lights");
      s.power = 1;
    },
    drop(ship) {
      for (const s of slots) if (s.ship === ship) {
        s.ship = null;
        s.root.visible = false;
        s.root.position.y = -400;
      }
    },
    update(dt) {
      if (!pts) return;
      time += dt;
      n = 0;
      const C = ctx.camera.position;
      for (const s of slots) {
        const o = s.ship;
        if (!o) {
          if (time > 1) s.root.visible = false;
          continue;
        }
        e.set(o.pitch, -o.yaw, -o.roll);
        s.root.position.set(o.x, o.y - o.sink, o.z);
        s.root.quaternion.setFromEuler(e);
        s.root.updateMatrixWorld();
        let p = o.phase === "wrecked" ? o.sink > 1.6 ? 0 : Math.sin(time * 31) * Math.sin(time * 13.7) > o.sink * 0.9 - 0.9 ? 1 : 0.15 : o.phase === "refused" || o.phase === "landed" ? smooth(0.3, 0.8, o.fade) : 1;
        s.power += (p - s.power) * Math.min(1, dt * 14);
        s.mat.opacity = s.glass.opacity = o.phase === "wrecked" ? 1 : o.fade;
        s.glass.emissiveIntensity = (o.fake ? 0.5 : 1.1) * s.power;
        s.mat.userData.glow.value.setRGB(DECK[0], DECK[1], DECK[2]).multiplyScalar((o.fake ? 0.1 : 0.55) * s.power);
        const see = Math.atan2(C.x - o.x, -(C.z - o.z)) - o.yaw;
        for (const k in s.M.lamps) {
          const K = KIND[k];
          if (!K) continue;
          v.copy(s.M.lamps[k]).applyMatrix4(s.root.matrixWorld);
          let on = 1;
          const A = ARC[k];
          if (A) {
            let b = (see - (A[0] + A[1]) * 0.5 * D) / D;
            b = Math.abs((b % 360 + 540) % 360 - 180);
            on = 1 - smooth(0, 4, b - (A[1] - A[0]) * 0.5);
          }
          const c = s.swap && k === "port" ? GREEN : s.swap && k === "star" ? RED : K.c;
          put(v.x, v.y, v.z, c, K.k * on * s.power * (o.fake && k.startsWith("deck") ? 0.3 : 1), K.m);
        }
      }
      const next = api.target(), h = ctx.sys.ocean;
      for (let i = 0; i < ROAD.marks.length; i++) {
        const [x, z] = ROAD.marks[i], y = h?.height?.(x, z) ?? 0, sx = (h?.height?.(x + 1.3, z) ?? y) - y, sz = (h?.height?.(x, z + 1.3) ?? y) - y;
        e.set(-sz * 0.4 + Math.sin(time * 1.1 + i) * 0.05, 0, sx * 0.4 + Math.cos(time * 0.9 + i * 2) * 0.05);
        q.setFromEuler(e);
        v.set(x, y - 0.15, z);
        m4.compose(v, q, one);
        buoys?.setMatrixAt(i, m4);
        const c = (time + i * 1.3) % 6, f = Math.floor(c / 0.8), on = f <= i ? smooth(0, 0.08, c - f * 0.8) * (1 - smooth(0.28, 0.42, c - f * 0.8)) : 0;
        w.copy(buoyLamp).applyMatrix4(m4);
        put(w.x, w.y, w.z, WHITE, 2.6 * on * (next === ROAD.marks[i] ? 1.5 : 1), 1.3);
      }
      if (buoys) buoys.instanceMatrix.needsUpdate = true;
      const r = ctx.sys.render?.size, U = pts.material.uniforms;
      U.uScale.value = (r?.sh || ctx.renderer.domElement.height) * 0.5 * ctx.camera.projectionMatrix.elements[5];
      U.uTime.value = time;
      pos.needsUpdate = tint.needsUpdate = form.needsUpdate = true;
      pts.geometry.setDrawRange(0, n);
    }
  };
}

// js/game/ships.js
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, V = ctx.THREE.Vector3, p = new V(), q = new V();
  let view, next = 0, asked = false, pumped = 0;
  const lamp = () => ctx.sys.lamp, audio = () => ctx.sys.audio, earn = (n, why) => ctx.sys.money ? ctx.sys.money.earn(n, why) : S.run.cash += n;
  const sea = (x, z) => ctx.sys.ocean?.height?.(x, z) ?? 0;
  const byId = (id, fake) => (fake ? FAKE : REAL).find((s) => s.id === id) || REAL.find((s) => s.id === id);
  const api = {
    RULES,
    marks: ROAD.marks,
    plan: (n) => SHIP_PLAN[n] || [],
    get pumped() {
      return pumped > 0;
    },
    async init() {
      const add = makeSpots(ctx).add, pump = anchorPos(ctx, "places", ["horn.pump", "pump"], PLACES.horn[0] - 1, PLACES.horn[2] + 1, PLACES.horn[1] - 0.8), lever = anchorPos(ctx, "places", ["horn.lever", "lever"], PLACES.horn[0] + 0.6, PLACES.horn[2] + 1.4, PLACES.horn[1] + 0.8);
      add({ id: "horn.pump", pos: pump, label: "Pump the air tank", hold: RULES.pump, when: () => S.run.night > 1 && pumped <= 0, use: () => {
        pumped = 60;
        audio()?.play?.("pump", { pos: pump(p) });
      } });
      add({ id: "horn.pull", pos: lever, label: "Pull the lever", when: () => pumped > 0, use: () => {
        pumped = 0;
        api.horn(lever(p));
      } });
      if (ctx.renderer) {
        view = makeView(ctx, api);
        await view.init();
      }
    },
    reset() {
      for (const s of S.ships) view?.drop(s);
      S.ships.length = 0;
      next = 0;
      asked = false;
      pumped = 0;
    },
    spawn(o = {}) {
      if (!o.id && !o.name) {
        o = { ...api.plan(S.run.night)[next] || { id: "provider" }, ...o };
        next++;
      }
      const d = byId(o.id, o.fake) || REAL[0], rng = ctx.rng, [x, z] = ROAD.from, s = {
        id: d.id,
        name: o.name || d.name,
        fake: !!o.fake,
        practice: !!o.practice,
        captain: d.captain,
        model: o.fake ? "ghost" : d.model,
        len: d.len,
        tells: o.fake ? o.tells || tellsFor(S.run.night, d.id, rng) : [],
        x: x + rng.range(-20, 20),
        y: 0,
        z: z + rng.range(-25, 25),
        yaw: 0,
        roll: 0,
        pitch: 0,
        v: RULES.speed,
        phase: "far",
        mark: 0,
        hold: 0,
        dark: 0,
        lost: 0,
        lit: 0,
        markLit: 0,
        gone: false,
        fade: 1,
        t: 0,
        horn: 6,
        talk: 12,
        sink: 0,
        bell: 3,
        found: -1
      };
      s.yaw = Math.atan2(-s.x, s.z);
      S.ships.push(s);
      view?.add(s);
      bus.emit("ship:spawn", { ship: s });
      return s;
    },
    list: () => (ON_LIST[S.run.night] || []).map((id) => byId(id).name),
    juneList: () => api.list(),
    onList: (name) => api.list().includes(name),
    checks: (s) => ({ name: !s.tells.includes("name"), lights: !s.tells.includes("lights"), echo: !s.tells.includes("echo"), talk: !s.tells.includes("talk") }),
    ask(s) {
      if (asked) return null;
      asked = true;
      const r = !api.onList(s.name) ? "no" : s.fake ? "unsure" : "yes";
      ctx.sys.voice?.say?.("june.ship." + r);
      return r;
    },
    target() {
      for (const s of S.ships) if ((s.phase === "near" || s.phase === "lost" || s.phase === "drift") && s.mark < 3) return ROAD.marks[s.mark];
      return null;
    },
    // Long low note. Anything solid sends it back; the delay tells you how far.
    horn(from = null) {
      const x = from?.x ?? PLACES.horn[0], z = from?.z ?? PLACES.horn[1];
      let n = 0;
      audio()?.play?.("horn_fog", { pos: q.set(x, PLACES.horn[2] + 2, z), ref: 20 });
      bus.emit("horn", { night: S.run.night });
      for (const s of S.ships) {
        if (s.gone) continue;
        const d = Math.hypot(s.x - x, s.z - z);
        if (d > 520) continue;
        if (s.tells.includes("echo")) {
          bus.emit("horn:none", { ship: s });
          continue;
        }
        n++;
        echo(s, d);
      }
      return n;
    },
    fixed(dt) {
      if (pumped > 0) pumped -= dt;
      for (let i = S.ships.length - 1; i >= 0; i--) {
        const s = S.ships[i];
        s.t += dt;
        if (s.gone) {
          S.ships.splice(i, 1);
          view?.drop(s);
          continue;
        }
        move(s, dt);
        light(s, dt);
        ride(s, dt);
        chatter(s, dt);
      }
    },
    update(dt) {
      view?.update(dt);
    },
    snapshot: () => ({ ships: structuredClone(S.ships), next, asked }),
    restore(o) {
      if (!o) return;
      api.reset();
      for (const s of structuredClone(o.ships)) {
        S.ships.push(s);
        view?.add(s);
      }
      next = o.next;
      asked = o.asked;
    }
  };
  function echo(s, d) {
    const delay = 2 * d / RULES.sound;
    bus.emit("horn:echo", { ship: s, delay, bearing: Math.atan2(s.x, -s.z) });
    ctx.after(delay, () => audio()?.play?.("horn_echo", { pos: q.set(s.x, 6, s.z), ref: 30 }));
  }
  function steer(s, tx, tz, dt) {
    let a = Math.atan2(tx - s.x, -(tz - s.z)) - s.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    const w = 0.11 * dt * Math.min(1, 0.35 + s.v / 6);
    s.yaw += Math.min(w, Math.max(-w, a));
    s.x += Math.sin(s.yaw) * s.v * dt;
    s.z -= Math.cos(s.yaw) * s.v * dt;
  }
  function move(s, dt) {
    let want = RULES.speed, tx, tz;
    if (s.phase === "refused") {
      s.fade -= dt / 9;
      s.v += (1.2 - s.v) * dt * 0.5;
      s.sink += dt * 0.12;
      if (s.fade <= 0) s.gone = true;
      steer(s, s.x + Math.sin(s.yaw) * 50, s.z - Math.cos(s.yaw) * 50, dt);
      return;
    }
    if (s.phase === "wrecked") {
      s.v = 0;
      s.roll += (-0.42 - s.roll) * dt * 0.25;
      s.sink += dt * 0.09;
      s.fade = Math.max(0, s.fade - dt / 45);
      if (s.fade <= 0) s.gone = true;
      return;
    }
    if (s.phase === "clear" || s.phase === "landed") {
      tx = ROAD.out[0];
      tz = ROAD.out[1];
      if (Math.hypot(tx - s.x, tz - s.z) < 40 || s.phase === "landed" && (s.fade -= dt / 25) <= 0) s.gone = true;
    } else if (s.phase === "drift") {
      [tx, tz] = ROAD.teeth;
      want = RULES.drift;
      if (Math.hypot(tx - s.x, tz - s.z) < 14) return wreck(s);
    } else {
      const m = ROAD.marks[s.mark];
      tx = m[0] * 1.07;
      tz = m[1] * 1.07;
      const d = Math.hypot(tx - s.x, tz - s.z);
      if (s.phase === "far") {
        if (d < RULES.near) s.phase = "near";
        else tx = tz = 0;
      }
      if (d < 26) want = RULES.slow;
      s.v += (want - s.v) * Math.min(1, dt * 0.8);
      if (d < 9) {
        s.v = Math.min(s.v, 0.3);
        bobInPlace(s, dt);
        grope(s, dt);
        return;
      }
    }
    s.v += (want - s.v) * Math.min(1, dt * 0.5);
    steer(s, tx, tz, dt);
  }
  const bobInPlace = (s, dt) => {
    const m = ROAD.marks[Math.min(2, s.mark + 1)];
    let a = Math.atan2(m[0] - s.x, -(m[1] - s.z)) - s.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    s.yaw += Math.min(0.03 * dt, Math.max(-0.03 * dt, a));
  };
  function grope(s, dt) {
    if (s.fake) return;
    if (s.markLit > 0.2) {
      s.lost = Math.max(0, s.lost - dt);
      return;
    }
    if (s.lost === 0) {
      bus.emit("ship:lost", { ship: s });
      ctx.sys.voice?.say?.(`captain.${s.captain}.lost`);
    }
    s.lost += dt;
    if (s.lost >= RULES.lost) s.phase = "drift";
  }
  function light(s, dt) {
    const L = lamp();
    if (!L?.beamHits || s.phase === "clear" || s.phase === "landed" || s.phase === "refused" || s.phase === "wrecked") {
      s.lit = s.markLit = 0;
      return;
    }
    s.lit = L.beamHits(p.set(s.x, 4, s.z), RULES.shipR);
    const m = ROAD.marks[s.mark];
    s.markLit = L.beamHits(p.set(m[0], 0.5, m[1]), RULES.markR);
    if (s.phase === "far") return;
    if (s.markLit > 0.2) {
      if (s.phase === "drift") {
        s.phase = "near";
        s.lost = RULES.lost - 12;
      }
      s.hold += dt;
      if (s.hold >= RULES.mark) {
        s.hold = 0;
        s.mark++;
        bus.emit("ship:mark", { ship: s, i: s.mark });
        if (s.mark >= 3) {
          s.mark = 2;
          guided(s);
          return;
        }
      }
    }
    if (s.fake) {
      if (s.lit > 0.15 || s.markLit > 0.15) s.dark = Math.max(0, s.dark - dt * 2);
      else {
        s.dark += dt;
        if (s.dark >= RULES.refuse) refused(s);
      }
    }
  }
  function guided(s) {
    s.phase = s.fake ? "landed" : "clear";
    if (s.fake) S.run.flags.fakeHome = true;
    else {
      if (!s.practice) {
        S.run.shipsGuided++;
        earn(PAY.ship, "ships");
      }
      ctx.sys.voice?.say?.(`captain.${s.captain}.clear`);
    }
    bus.emit("ship:guided", { ship: s });
  }
  function refused(s) {
    s.phase = "refused";
    S.run.fakesRefused++;
    S.perm.fakesRefused++;
    earn(PAY.fake, "fakes");
    bus.emit("ship:refused", { ship: s });
    if (S.perm.fakesRefused >= 5) bus.emit("achievement", { id: "no_echo" });
  }
  function wreck(s) {
    s.phase = "wrecked";
    audio()?.play?.("tower_groan", { pos: p.set(s.x, 3, s.z), ref: 40 });
    if (!s.practice) bus.emit("ship:wrecked", { ship: s });
    ctx.sys.voice?.say?.(`captain.${s.captain}.struck`);
  }
  function ride(s, dt) {
    const h = s.len * 0.32, w = s.len * 0.09, a = Math.sin(s.yaw), c = -Math.cos(s.yaw), f = sea(s.x + a * h, s.z + c * h), b = sea(s.x - a * h, s.z - c * h), l = sea(s.x + c * w, s.z - a * w), r = sea(s.x - c * w, s.z + a * w), k = Math.min(1, dt * 0.9);
    s.y += ((f + b) * 0.5 - s.y) * k;
    s.pitch += (Math.atan2(f - b, h * 2) - s.pitch) * k;
    if (s.phase !== "wrecked") s.roll += (Math.atan2(l - r, w * 2) * 0.7 + Math.sin(s.t * 0.7 + s.len) * 0.02 - s.roll) * k;
  }
  function chatter(s, dt) {
    if (s.phase !== "near" && s.phase !== "lost") return;
    if (!s.hailed) {
      s.hailed = true;
      bus.emit("ship:hail", { ship: s });
      ctx.sys.voice?.say?.(s.fake ? "fake.hail." + s.id : `ship.${s.id}.hail`);
    }
    s.horn -= dt;
    if (s.horn <= 0) {
      s.horn = 26 + ctx.rng() * 8;
      const dull = s.tells.includes("echo");
      audio()?.play?.(dull ? "horn_wrong" : "horn_ship", { pos: p.set(s.x, 8, s.z), ref: 26 });
      bus.emit("ship:horn", { ship: s });
      if (!dull) {
        const d = Math.hypot(s.x, s.z);
        ctx.after(d / RULES.sound * 2, () => audio()?.play?.("horn_echo", { pos: q.set(0, LAMP_Y * 0.5, 0), gain: 0.35, ref: 20 }));
      }
    }
    if (S.weather.fog > 0.3) {
      const m = ROAD.marks[s.mark];
      s.bell -= dt;
      if (s.bell <= 0) {
        s.bell = 4.4 + Math.sin(s.t * 1.7) * 1.5;
        audio()?.play?.("bell_far", { pos: p.set(m[0], 3, m[1]), gain: 0.8, rate: 0.84, ref: 34 });
        bus.emit("buoy:bell", { ship: s, i: s.mark });
      }
      if (s.markLit > 0.2 && s.found !== s.mark) {
        s.found = s.mark;
        audio()?.play?.(s.tells.includes("echo") ? "horn_wrong" : "horn_ship", { pos: p.set(s.x, 8, s.z), gain: 0.6, rate: 1.06, ref: 26 });
        bus.emit("ship:found", { ship: s, i: s.mark });
      }
    }
    s.talk -= dt;
    if (s.talk <= 0) {
      s.talk = 24 + ctx.rng() * 10;
      const odd = s.fake && s.tells.includes("talk");
      ctx.sys.voice?.say?.(s.fake ? odd ? S.run.night === 2 && s.mark === 0 && s.dark < 6 ? "fake.n2.off" : "fake." + ctx.rng.int(1, 6) : `captain.b.grumpy${ctx.rng.int(1, 6)}` : `captain.${s.captain}.grumpy${ctx.rng.int(1, 6)}`);
      bus.emit("ship:talk", { ship: s, odd });
    }
  }
  return api;
}
export {
  create as default
};
