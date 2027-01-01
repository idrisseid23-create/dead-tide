import {
  groundHeight
} from "../core/part-XLOGB446.js";
import {
  LAMP_Y,
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/debug/debug.js
var P = Math.PI;
var g = (x, z, up = 1.62) => +(groundHeight(x, z) + up).toFixed(2);
var SHOTS = {
  beach_sea: [33.5, g(33.5, 14), 14, 1.45, -0.1],
  beach_low: [39, g(39, 16, 0.5), 16, 0.75, -0.05],
  beach_tower: [43, g(43, 20), 20, -1.1, 0.34],
  beach_south: [37, g(37, 1), 1, 2.75, -0.08],
  body_close: [39.6, g(39.6, 12.4, 1.2), 12.4, 1, -0.55],
  bell: [31, g(31, 7), 7, 2.3, -0.02],
  boathouse: [30, g(30, -2), -2, 2.35, 0.02],
  dock: [-6, g(-6, 30), 30, P, -0.06],
  dock_tower: [-7, Math.max(2.9, g(-7, 42, 2)), 42, 0.12, 0.42],
  door: [1.5, g(1.5, 15), 15, -0.15, 0.12],
  path: [12, g(12, 13), 13, 1.75, -0.06],
  cliffs: [-34, g(-34, 8), 8, -0.35, -0.05],
  graves: [-16, g(-16, -19), -19, -0.75, -0.06],
  cottage: [12, g(12, -13), -13, 2.2, 0.03],
  hole: [-4.5, g(-4.5, -14.5), -14.5, -2.5, -0.25],
  tower_far: [-40, 3, 70, 0.52, 0.2],
  kitchen: [1.9, TOP + 1.62, 1.9, -0.8, -0.08],
  bunk: [-1.6, TOP + 10.8 + 1.62, 1.2, 0.9, -0.08],
  lamp_room: [1.9, TOP + 21.6 + 1.62, 0.9, 1.7, -0.22],
  balcony: [3.9, TOP + 21.6 + 1.62, 1.2, 1.3, -0.42]
};
var LIMITS = { low: { calls: 200, tris: 35e4, memMB: 250 }, medium: { calls: 350, tris: 8e5, memMB: 450 }, high: { calls: 600, tris: 18e5, memMB: 900 } };
function create(ctx) {
  if (!ctx.flags.debug) return {};
  const { state, bus, THREE } = ctx, cam = { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, keys = {}, v = new THREE.Vector3();
  let holdW = null, holdL = null, holdF = null, speed = 1, div = null, last = 0, frames = 0, fps = 0;
  const S = ctx.sys, call = (o, f, ...a) => {
    if (typeof o?.[f] !== "function") {
      console.warn("[dbg] not in this build:", f);
      return null;
    }
    return o[f](...a);
  };
  function memory() {
    const seenT = /* @__PURE__ */ new Set(), seenG = /* @__PURE__ */ new Set();
    let tex = 0, geo = 0, rt = 0, sh = 0;
    const size = (t) => {
      const i = t.image;
      if (!i || seenT.has(t.source?.uuid ?? t.uuid)) return;
      seenT.add(t.source?.uuid ?? t.uuid);
      const w = i.width || i.videoWidth || 0, h = i.height || 0, d = i.depth || 1, bpp = (t.type === THREE.HalfFloatType ? 2 : t.type === THREE.FloatType ? 4 : 1) * (t.format === THREE.RedFormat ? 1 : t.format === THREE.RGFormat ? 2 : 4);
      tex += w * h * d * bpp * (t.generateMipmaps && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter ? 4 / 3 : 1);
    };
    const mat = (m) => {
      for (const k in m) if (m[k]?.isTexture) size(m[k]);
      if (m.uniforms) for (const k in m.uniforms) {
        const x = m.uniforms[k]?.value;
        if (x?.isTexture) size(x);
        else if (Array.isArray(x)) {
          for (const y of x) if (y?.isTexture) size(y);
        }
      }
    };
    ctx.scene.traverse((o) => {
      const q = o.geometry;
      if (q && !seenG.has(q)) {
        seenG.add(q);
        for (const k in q.attributes) geo += (q.attributes[k].array ?? q.attributes[k].data?.array)?.byteLength || 0;
        geo += q.index?.array?.byteLength || 0;
      }
      if (o.instanceMatrix) geo += o.instanceMatrix.array.byteLength;
      const m = o.material;
      if (m) Array.isArray(m) ? m.forEach(mat) : mat(m);
      if (o.skeleton?.boneTexture) size(o.skeleton.boneTexture);
      if (o.isLight && o.shadow?.map) sh += o.shadow.map.width * o.shadow.map.height * 8;
    });
    if (ctx.scene.environment) size(ctx.scene.environment);
    for (const t of S.render?.targets?.() ?? []) {
      const px = t.width * t.height;
      rt += px * 8 * (t.texture.generateMipmaps ? 4 / 3 : 1) + (t.depthTexture ? px * 4 : 0) + (t.samples ? px * 12 * t.samples : 0);
    }
    const MB = (b) => +(b / 1048576).toFixed(1), z = S.render?.size;
    const screen = z ? z.w * z.h * 4 * 2 : 0;
    return { textures: MB(tex), geometry: MB(geo), targets: MB(rt + screen), shadows: MB(sh), total: MB(tex + geo + rt + sh + screen) };
  }
  const api = {
    shots: SHOTS,
    limits: LIMITS,
    camera(x, y, z, yaw = 0, pitch = 0) {
      if (x === void 0) {
        cam.on = false;
        return;
      }
      Object.assign(cam, { on: true, x, y, z, yaw, pitch });
      place();
    },
    freeze(on = true) {
      if (on) {
        if (ctx.flags.speed) speed = ctx.flags.speed;
        ctx.flags.speed = 0;
      } else ctx.flags.speed = speed || 1;
      return on;
    },
    weather(name, seconds = 0) {
      if (name === null) {
        holdW = null;
        call(S.weather, "auto", true);
      } else if (typeof name === "object") holdW = { ...name };
      else {
        holdW = null;
        if (S.weather?.set) S.weather.set(name, seconds);
        else console.warn("[dbg] no weather system");
      }
    },
    night(n, h) {
      const r = call(S.night, "start", n, h !== void 0 ? { at: h } : {});
      if (h !== void 0 && S.night?.skipTo && state.clock.h < h) S.night.skipTo(h);
      return r;
    },
    lamp(level, o = {}) {
      if (level === null) {
        holdL = null;
        return;
      }
      holdL = { level, ...o };
      if (o.at) {
        const [x, y, z] = o.at;
        holdL.yaw = Math.atan2(x, -z);
        holdL.pitch = Math.atan2(y - LAMP_Y, Math.hypot(x, z));
      }
    },
    flash(on) {
      holdF = on === null ? null : !!on;
      state.player.flash = !!on;
    },
    spawn(kind, opts = {}) {
      const c = ctx.camera;
      c.updateMatrixWorld();
      v.set(0, 0, -1).transformDirection(c.matrixWorld);
      const l = Math.hypot(v.x, v.z) || 1, x = c.position.x + v.x / l * 4, z = c.position.z + v.z / l * 4, pos = opts.pos ?? new THREE.Vector3(x, groundHeight(x, z), z);
      if (kind === "body") return call(S.bodies, "spawn", opts.who ?? null, opts.kind ?? null, opts);
      if (kind === "ship") return call(S.ships, "spawn", opts);
      if (S.enemies?.TYPES?.[kind]) return S.enemies.spawn(kind, { x: pos.x, y: pos.y, z: pos.z, ...opts });
      return call(S.humans, "spawn", kind, { yaw: 0, lod: 0, ...opts, pos });
    },
    budgets() {
      const r = ctx.renderer, i = r?.info, q = ctx.quality.name, L = LIMITS[q], t = S.governor?.times, m = r ? memory() : { total: 0 };
      const out = { level: q, calls: i?.render.calls ?? 0, tris: i?.render.triangles ?? 0, programs: i?.programs?.length ?? 0, textures: i?.memory.textures ?? 0, geometries: i?.memory.geometries ?? 0, memMB: m, cpuMs: +(t?.cpu ?? 0).toFixed(2), gameMs: +(t?.game ?? 0).toFixed(2), gpuMs: +(t?.gpuMs ?? -1).toFixed(2), shadowMaps: S.lights?.shadowsDrawn ?? 0, scale: ctx.quality.scale, givenAway: S.governor?.step ?? 0, fps: Math.round(fps), limits: L, over: [] };
      if (L) {
        if (out.calls > L.calls) out.over.push("calls");
        if (out.tris > L.tris) out.over.push("tris");
        if (m.total > L.memMB) out.over.push("memMB");
        if (out.shadowMaps > ctx.quality.shadows) out.over.push("shadowMaps");
      }
      return out;
    },
    cpu(seconds = 5) {
      const t = performance.now();
      ctx.advance(seconds);
      return +((performance.now() - t) / (seconds * 60)).toFixed(3);
    },
    settle(n = 24) {
      for (let k = 0; k < n; k++) ctx.draw(0);
      S.render?.snapExposure?.();
      ctx.draw(0);
    },
    shot(name, settle = 24) {
      const s = SHOTS[name];
      if (!s) throw new Error("no shot " + name);
      api.camera(...s);
      if (settle) api.settle(settle);
      return name;
    },
    exposure: () => S.render?.read?.() ?? null,
    overlay(on = !div) {
      if (!on) {
        div?.remove();
        div = null;
        return;
      }
      if (div) return;
      div = document.createElement("pre");
      div.style.cssText = "position:fixed;left:8px;top:8px;margin:0;padding:6px 9px;z-index:99;pointer-events:none;background:rgba(3,8,8,.72);color:#bfd8d2;font:11px/1.45 ui-monospace,monospace;white-space:pre";
      document.body.append(div);
      last = 0;
    }
  };
  function place() {
    const c = ctx.camera;
    c.up.set(0, 1, 0);
    c.rotation.order = "YXZ";
    c.position.set(cam.x, cam.y, cam.z);
    c.rotation.set(cam.pitch, -cam.yaw, 0);
    c.updateMatrixWorld();
  }
  function fly(dt) {
    const s = dt * (keys.Shift ? 18 : 4), f = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), r = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), u = (keys.PageUp ? 1 : 0) - (keys.PageDown ? 1 : 0);
    if (!f && !r && !u) return;
    cam.x += (Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * r) * s;
    cam.z += (-Math.cos(cam.yaw) * f + Math.sin(cam.yaw) * r) * s;
    cam.y += u * s + Math.sin(cam.pitch) * f * s;
  }
  addEventListener("keydown", (e) => {
    keys[e.key] = true;
    if (e.code === "Backquote") api.overlay();
  });
  addEventListener("keyup", (e) => {
    keys[e.key] = false;
  });
  ctx.dbg = api;
  return {
    // Late in the frame: what is held here wins over the systems that own it, for the picture only.
    update(dt) {
      if (cam.on) {
        fly(ctx.rawDt || dt);
        place();
      }
      if (holdW) Object.assign(state.weather, holdW);
      if (holdF !== null) state.player.flash = holdF;
      if (holdL) {
        const b = state.lamp.beam;
        state.lamp.level = holdL.level;
        for (const k of ["yaw", "pitch", "mirror", "strip", "shaft"]) if (holdL[k] !== void 0) b[k] = holdL[k];
        if (holdL.yaw !== void 0) {
          b.dx = void 0;
          if (holdL.mirror === void 0) b.mirror = false;
        }
      }
      frames++;
      const now = performance.now();
      if (div && now - last > 250) {
        fps = last ? frames * 1e3 / (now - last) : 0;
        last = now;
        frames = 0;
        const b = api.budgets(), c = ctx.camera.position, w = state.weather;
        div.textContent = `${b.fps} fps  ${b.level} x${b.scale.toFixed(2)} -${b.givenAway}   game ${b.gameMs} ms  all ${b.cpuMs} ms  gpu ${b.gpuMs < 0 ? "?" : b.gpuMs + " ms"}
${b.calls} calls  ${(b.tris / 1e3).toFixed(0)}k tris  ${b.programs} programs  ${b.textures} textures  ~${b.memMB.total} MB  ${b.shadowMaps} shadow maps${b.over.length ? "\nOVER: " + b.over.join(", ") : ""}
${c.x.toFixed(1)} ${c.y.toFixed(1)} ${c.z.toFixed(1)}  room ${state.player.room}  hour ${state.clock.h.toFixed(2)}  ${w.name} wind ${w.wind.toFixed(0)} rain ${w.rain.toFixed(2)} fog ${w.fog.toFixed(2)}
lamp ${(state.lamp.level * 100).toFixed(0)}%  stir ${state.stir.toFixed(0)}  errors ${ctx.errors.length}  missing ${ctx.missing.join(" ")}`;
      }
    }
  };
}
export {
  LIMITS,
  SHOTS,
  create as default
};
