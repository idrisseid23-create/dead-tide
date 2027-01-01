import {
  WEAPONS
} from "../core/part-VIKSDVXI.js";
import "../core/part-KDRHLFE6.js";
import "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/game/combat-fx.js
function makeCombatFx(ctx) {
  const T = ctx.THREE, V = T.Vector3, v = new V(), w = new V(), dir = new V(), UP = new V(0, 1, 0), q = new T.Quaternion(), P = ctx.state.player, burst = (n, p, o) => ctx.sys.particles?.burst?.(n, p, o);
  const S1 = { n: 9, speed: 7, spread: 0.22, dir, size: 0.018, life: 0.28, color: new T.Color(3, 1.7, 0.6) }, S2 = { n: 7, speed: 1.7, spread: 0.5, dir, size: 0.34, life: 1.5, alpha: 0.55 }, WET = { n: 16, speed: 2.4, spread: 0.9, dir, size: 0.03 }, MIST = { n: 4, speed: 0.8, spread: 0.8, dir, size: 0.3, alpha: 0.5 };
  const EMBER = { n: 2, speed: 1.3, spread: 1, dir: UP, size: 0.02, life: 0.7, color: new T.Color(4, 0.9, 0.5) }, SMOKE = { n: 1, speed: 0.7, spread: 0.35, dir: UP, size: 0.5, life: 2.4, alpha: 0.5, color: new T.Color(0.9, 0.42, 0.34) };
  let root = null, flashH = null, flash = null, t = 9, len = 0.07, power = 1, bolts = [], flares = [], late = [];
  function build() {
    root = new T.Group();
    root.name = "shots";
    ctx.scene.add(root);
    flashH = ctx.sys.lights?.practical?.({ pos: new V(), color: "#ffc98a", intensity: 0, range: 14, halo: 1.4 });
    const g = new T.BufferGeometry(), p = [], c = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI, r = 0.09 + 0.05 * (i * 7 % 3), x = Math.cos(a) * r, y = Math.sin(a) * r, l = 0.24 + 0.12 * (i * 5 % 3);
      p.push(-x, -y, 0, x, y, 0, x * 0.1, y * 0.1, -l);
      c.push(0.5, 0.2, 0.05, 0.5, 0.2, 0.05, 1, 0.5, 0.15);
      p.push(-x * 0.5, -y * 0.5, 0, x * 0.5, y * 0.5, 0, 0, 0, l * 0.25);
      c.push(1, 0.8, 0.5, 1, 0.8, 0.5, 0.6, 0.3, 0.1);
    }
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    flash = new T.Mesh(g, new T.MeshBasicMaterial({ name: "muzzle", vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: true }));
    flash.material.color.setScalar(9);
    flash.visible = false;
    flash.frustumCulled = false;
    root.add(flash);
    const iron = new T.MeshStandardMaterial({ name: "bolt", color: 3354667, roughness: 0.45, metalness: 0.85 }), shaft = new T.CylinderGeometry(7e-3, 7e-3, 0.62, 7).rotateX(Math.PI / 2), head = new T.ConeGeometry(0.02, 0.09, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.35);
    for (let i = 0; i < 3; i++) {
      const b = new T.Group();
      b.add(new T.Mesh(shaft, iron), new T.Mesh(head, iron));
      b.visible = false;
      root.add(b);
      bolts.push({ o: b, fly: 0, t: 0, to: new V(), from: new V(), e: null, off: new V(), yaw: 0 });
    }
    const hot = new T.MeshBasicMaterial({ name: "flare", color: new T.Color(7, 1.5, 1) }), stick = new T.CylinderGeometry(0.013, 0.013, 0.09, 8), ball = new T.SphereGeometry(0.028, 10, 8);
    for (let i = 0; i < 3; i++) {
      const b = new T.Group(), a = new T.Mesh(stick, iron), c2 = new T.Mesh(ball, hot);
      c2.position.y = 0.055;
      b.add(a, c2);
      b.visible = false;
      root.add(b);
      flares.push({ o: b, c: c2, f: null, s: 0 });
    }
  }
  function muzzle(name, ray, out) {
    const it = ctx.sys.body?.items?.get?.(name);
    dir.copy(ray.dir);
    if (it?.visible && ctx.sys.body.human?.root.visible) {
      it.updateWorldMatrix(true, false);
      return out.set(0, name === "flare" ? 0.17 : 0.62, 0).applyMatrix4(it.matrixWorld);
    }
    w.crossVectors(ray.dir, UP).normalize();
    return out.copy(ray.origin).addScaledVector(ray.dir, 0.8).addScaledVector(w, 0.13).addScaledVector(UP, -0.14);
  }
  const api = {
    shot(name, ray, e) {
      if (!ctx.renderer) return;
      if (!root) build();
      const m = muzzle(name, ray, new V());
      t = 0;
      len = name === "shotgun" ? 0.085 : 0.06;
      power = name === "shotgun" ? 1 : name === "flare" ? 0.55 : 0.16;
      flashH.pos.copy(m).addScaledVector(ray.dir, 0.25);
      flashH.color.set(name === "flare" ? "#ff8a66" : "#ffc98a");
      flash.visible = name !== "harpoon";
      flash.position.copy(m);
      flash.quaternion.setFromUnitVectors(w.set(0, 0, -1), ray.dir);
      flash.scale.setScalar(name === "shotgun" ? 1.5 : 0.7);
      flash.rotateZ(P.yaw * 7.3 % 6);
      S1.n = name === "shotgun" ? 14 : name === "flare" ? 7 : 0;
      if (S1.n) burst("sparks", m, S1);
      S2.n = name === "shotgun" ? 9 : 4;
      S2.alpha = name === "harpoon" ? 0.25 : 0.55;
      burst("steam", m, S2);
      if (name === "harpoon") {
        const b = bolts.sort((a, c) => c.t - a.t)[0], d = e ? Math.hypot(e.x - m.x, e.y + 1.2 - m.y, e.z - m.z) : reach(ray, 22);
        b.from.copy(m);
        b.e = e || null;
        b.to.copy(ray.origin).addScaledVector(ray.dir, d);
        if (e) {
          b.to.y = Math.min(e.y + 1.5, Math.max(e.y + 0.7, b.to.y));
          b.off.set(b.to.x - e.x, b.to.y - e.y, b.to.z - e.z);
          b.off.x *= 0.35;
          b.off.z *= 0.35;
          b.to.set(e.x + b.off.x, e.y + b.off.y, e.z + b.off.z);
        }
        b.yaw = e ? e.yaw : 0;
        b.fly = Math.max(0.05, d / 60);
        b.t = 0;
        b.o.visible = true;
        b.o.quaternion.copy(flash.quaternion);
      }
      if (e && name !== "harpoon") late.push({ t: name === "flare" ? 0.12 : 0.03, e, big: name === "shotgun" });
      if (!e && name === "shotgun") {
        const d = reach(ray, 16);
        if (d < 15.5) {
          v.copy(ray.origin).addScaledVector(ray.dir, d - 0.05);
          dir.copy(ray.dir).negate();
          S1.n = 8;
          burst("sparks", v, S1);
          burst("dust", v, MIST);
        }
      }
    },
    blow(name, e) {
      if (!ctx.renderer) return;
      if (!root) build();
      wet(e, name === "bat" || name === "axe");
    },
    flare(f) {
      if (!ctx.renderer) return;
      if (!root) build();
      const s = flares.find((q2) => !q2.f) || flares[0];
      s.f = f;
      s.s = 0;
      s.o.visible = true;
    },
    update(dt) {
      if (!root) return;
      t += dt;
      const k = t < len ? 1 - t / len : 0;
      flashH.intensity = 620 * power * k * k;
      flash.visible = flash.visible && t < 0.05;
      for (let i = late.length - 1; i >= 0; i--) {
        const q2 = late[i];
        if ((q2.t -= dt) <= 0) {
          late.splice(i, 1);
          if (!q2.e.gone) wet(q2.e, q2.big);
        }
      }
      for (const b of bolts) {
        if (!b.o.visible) continue;
        b.t += dt;
        if (b.t < b.fly) {
          b.o.position.lerpVectors(b.from, b.to, b.t / b.fly);
          continue;
        }
        if (b.e) {
          if (b.e.gone || b.t > 40) {
            b.o.visible = false;
            b.e = null;
            continue;
          }
          if (!b.hit) {
            b.hit = true;
            wet(b.e, true);
          }
          const a = b.e.yaw - b.yaw, c = Math.cos(a), s = Math.sin(a), lie = b.e.state === "down" ? 0.25 : 1;
          b.o.position.set(b.e.x + b.off.x * c - b.off.z * s, b.e.y + b.off.y * lie, b.e.z + b.off.x * s + b.off.z * c);
        } else {
          b.o.position.copy(b.to);
          if (!b.hit) {
            b.hit = true;
            v.copy(b.to);
            burst("sparks", v, EMBER);
          }
          if (b.t > 90) b.o.visible = false;
        }
      }
      for (const b of bolts) if (b.t < b.fly) b.hit = false;
      for (const s of flares) {
        const f = s.f;
        if (!f) continue;
        if (f.t <= 0) {
          s.f = null;
          s.o.visible = false;
          continue;
        }
        s.o.position.set(f.x, f.y, f.z);
        if (f.fly) {
          s.o.rotation.x += dt * 9;
        }
        const dim = Math.min(1, f.t / 2);
        s.c.scale.setScalar((1.1 + 0.5 * Math.sin(f.t * 41) * Math.sin(f.t * 17)) * (0.3 + 0.7 * dim) * Math.max(1, Math.min(3, s.o.position.distanceTo(ctx.camera.position) / 9)));
        if ((s.s -= dt) <= 0) {
          s.s = f.fly ? 0.02 : 0.07;
          v.set(f.x, f.y + 0.06, f.z);
          EMBER.n = f.fly ? 2 : 1;
          burst("sparks", v, EMBER);
          if ((s.n = (s.n || 0) + 1) % 2) burst("steam", v, SMOKE);
        }
      }
    },
    reset() {
      if (!root) return;
      flash.visible = false;
      flashH.intensity = 0;
      late.length = 0;
      for (const b of bolts) {
        b.o.visible = false;
        b.e = null;
        b.t = 99;
      }
      for (const s of flares) {
        s.f = null;
        s.o.visible = false;
      }
    }
  };
  function wet(e, big) {
    const d = Math.hypot(e.x - P.x, e.z - P.z) || 1;
    dir.set((e.x - P.x) / d, 0.35, (e.z - P.z) / d);
    v.set(e.x - dir.x * 0.2, e.y + (e.state === "down" ? 0.35 : 1.2), e.z - dir.z * 0.2);
    WET.n = big ? 26 : 14;
    burst("drip", v, WET);
    MIST.n = big ? 5 : 3;
    burst("mist", v, MIST);
  }
  const ro = { hit: false, dist: 0 };
  function reach(ray, far) {
    const ph = ctx.sys.physics;
    if (!ph?.ray) return far;
    ph.ray(ray.origin, ray.dir, far, ro);
    return ro.hit ? ro.dist : far;
  }
  return api;
}

// js/game/combat.js
function create(ctx) {
  const S = ctx.state, P = S.player, bus = ctx.bus, V = ctx.THREE.Vector3, ray = { origin: new V(), dir: new V() }, v = new V();
  let cool = 0, pend = 0, blow = null, flares = [];
  const fx = makeCombatFx(ctx);
  const aim = () => {
    ray.origin.set(P.x, P.y + (P.crouch ? 1 : 1.62), P.z);
    const c = Math.cos(P.pitch || 0);
    ray.dir.set(Math.sin(P.yaw) * c, Math.sin(P.pitch || 0), -Math.cos(P.yaw) * c);
  };
  const api = {
    get busy() {
      return cool > 0;
    },
    flares,
    fx,
    canSwing: () => cool <= 0 && !P.frozen && !P.carry && P.caught <= 0 && !S.menu && !S.choosing && !S.lamp.beam.held && ["night", "opening"].includes(S.mode),
    swing() {
      const w = S.run.weapon;
      if (!w || !api.canSwing()) return false;
      const q = WEAPONS[w];
      if (!q) return false;
      if (q.ammo) {
        if (!(S.run.ammo[q.ammo] > 0)) {
          cool = 0.5;
          bus.emit("player:empty", { weapon: w });
          ctx.sys.audio?.play?.("click");
          return false;
        }
        S.run.ammo[q.ammo]--;
        cool = q.every;
        bus.emit("player:shot", { weapon: w });
        ctx.sys.audio?.play?.(w === "shotgun" ? "shotgun" : w === "flare" ? "flare" : "harpoon");
        ctx.sys.player?.shake?.(w === "shotgun" ? 0.5 : 0.2);
        shoot(w, q);
        return true;
      }
      cool = q.every;
      pend = q.every * 0.3;
      blow = w;
      bus.emit("player:swing", { weapon: w, time: q.every });
      ctx.sys.audio?.play?.("swing", { gain: 0.6 });
      return true;
    },
    reset() {
      cool = pend = 0;
      blow = null;
      for (const f of flares) f.h?.remove?.();
      flares.length = 0;
      fx.reset();
    },
    update(dt) {
      fx.update(dt);
    },
    fixed(dt) {
      if (cool > 0) cool -= dt;
      if (S.input.firePressed && !aimingAtBody()) api.swing();
      if (pend > 0 && (pend -= dt) <= 0 && blow) {
        aim();
        const q = WEAPONS[blow], e = ctx.sys.enemies?.hit?.(ray, ctx.sys.money?.damageOf?.(blow) ?? q.dmg, { reach: blow === "axe" ? 2.1 : 1.9, arc: 0.6, weapon: blow });
        if (e) {
          fx.blow(blow, e);
          bus.emit("player:hit", { weapon: blow, e });
          ctx.sys.player?.shake?.(0.12);
          if (q.breaks) {
            for (const o of S.enemies) if (o.state === "hold") {
              o.state = "chase";
              o.t = -1;
            }
          }
        }
        blow = null;
      }
      for (let i = flares.length - 1; i >= 0; i--) {
        const f = flares[i];
        f.t -= dt;
        if (f.fly) {
          f.vy -= 9.81 * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.z += f.vz * dt;
          const g = ctx.sys.ground?.heightAt?.(f.x, f.z) ?? -1;
          if (f.y < Math.max(g, 0) + 0.05) {
            f.y = Math.max(g, 0) + 0.05;
            f.fly = false;
            light(f);
          } else stop(f, g, dt);
        }
        if (f.h) f.h.pos.set(f.x, f.y + 0.3, f.z);
        if (f.t <= 0) {
          f.h?.remove?.();
          flares.splice(i, 1);
        }
      }
    }
  };
  const aimingAtBody = () => {
    const b = ctx.sys.bodies?.current;
    return !!b && b.phase === "open" && P.pitch < -0.3;
  };
  function light(f) {
    for (const t of S.run.placed || []) if (t.kind === "oil" && Math.hypot(t.x - f.x, t.z - f.z) < 2.5 && Math.abs(t.y - f.y) < 2) {
      t.lit = 6;
      bus.emit("trap:lit", { trap: t });
    }
  }
  function shoot(w, q) {
    aim();
    const reach = w === "shotgun" ? q.range : w === "flare" ? 14 : 22, e = ctx.sys.enemies?.hit?.(ray, ctx.sys.money?.damageOf?.(w) ?? q.dmg, { reach, arc: w === "shotgun" ? 2.5 : 0.5, weapon: w });
    fx.shot(w, ray, e);
    if (e) {
      bus.emit("player:hit", { weapon: w, e });
      if (q.pin && !e.gone && !["fall", "down"].includes(e.state) && e.type !== "crowe" && !e.pin) ctx.sys.enemies.pin(e, q.pin);
    }
    if (w === "flare") {
      const f = { x: ray.origin.x + ray.dir.x * 0.5, y: ray.origin.y, z: ray.origin.z + ray.dir.z * 0.5, vx: ray.dir.x * 15, vy: ray.dir.y * 15 + 2, vz: ray.dir.z * 15, t: q.lasts, fly: true, h: null };
      if (e) {
        f.x = e.x;
        f.y = e.y + 0.2;
        f.z = e.z;
        f.fly = false;
        light(f);
      }
      f.h = ctx.renderer && ctx.sys.lights?.practical?.({ pos: v.set(f.x, f.y, f.z).clone(), color: "#ff6a4a", intensity: 40, flicker: 0.35, range: 12, halo: 2 });
      flares.push(f);
      fx.flare(f);
    }
  }
  const ro = { hit: false, dist: 0 }, d2 = new V();
  function stop(f, g, dt) {
    const ph = ctx.sys.physics;
    if (!ph?.ray) return;
    const l = Math.hypot(f.vx, f.vy, f.vz) || 1;
    d2.set(f.vx / l, f.vy / l, f.vz / l);
    v.set(f.x, f.y, f.z);
    ph.ray(v, d2, l * dt + 0.06, ro);
    if (!ro.hit) return;
    f.vx *= -0.12;
    f.vz *= -0.12;
    if (f.vy < 0 && d2.y < -0.6) {
      f.y -= Math.max(0, ro.dist - 0.05);
      f.fly = false;
      light(f);
    } else f.vy = Math.min(f.vy, 0) * 0.3;
  }
  return api;
}
export {
  create as default
};
