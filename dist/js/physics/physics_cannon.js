import "../core/part-M3WFDSJA.js";

// js/physics/physics_cannon.js
var W = 1;
var P = 2;
var L = 4;
var M = 8;
var C = 16;
async function createCannon() {
  const K = await import("cannon-es"), world = new K.World({ gravity: new K.Vec3(0, -9.81, 0), frictionGravity: new K.Vec3(0, -9.81 / 60, 0) });
  world.broadphase = new K.SAPBroadphase(world);
  world.narrowphase.enableFrictionReduction = true;
  world.allowSleep = false;
  world.solver.iterations = 14;
  world.solver.tolerance = 1e-4;
  world.defaultContactMaterial.friction = 0.5;
  world.defaultContactMaterial.restitution = 0.05;
  world.defaultContactMaterial.contactEquationStiffness = 3e6;
  world.defaultContactMaterial.contactEquationRelaxation = 4;
  const v1 = new K.Vec3(), v2 = new K.Vec3(), mats = /* @__PURE__ */ new Map();
  const mat = (f) => {
    f = Math.round(f * 50) / 50;
    let m = mats.get(f);
    if (!m) {
      m = new K.Material({ friction: f, restitution: 0.05 });
      mats.set(f, m);
    }
    return m;
  };
  const fix = (shape, p, f, group, q) => {
    shape.collisionFilterGroup = group;
    shape.collisionFilterMask = group === C ? C : P | L | M;
    shape.material = mat(Math.sqrt(f ?? 0.7));
    const b = new K.Body({ mass: 0, material: shape.material });
    b.collisionFilterGroup = W;
    b.collisionFilterMask = P | L;
    b.addShape(shape);
    b.position.set(p[0], p[1], p[2]);
    if (q) b.quaternion.copy(q);
    world.addBody(b);
    return b;
  };
  const balls = (s) => {
    const r = s.t === "box" ? Math.max(0.02, Math.min(s.hx, s.hy, s.hz) * 0.6) : s.r * 0.7, o = [];
    if (s.t === "box") for (let i = 0; i < 8; i++) o.push([(i & 1 ? 1 : -1) * (s.hx - r), (i & 2 ? 1 : -1) * (s.hy - r), (i & 4 ? 1 : -1) * (s.hz - r), r]);
    else if (s.t === "cylinder") for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 3;
      o.push([Math.cos(a) * (s.r - 0.03), (i < 6 ? 1 : -1) * (s.hh - 0.03), Math.sin(a) * (s.r - 0.03), 0.03]);
    }
    return o;
  };
  return {
    name: "cannon",
    world,
    fixedMesh: (pos, idx, f) => fix(new K.Trimesh(pos, idx), [0, 0, 0], f, C),
    fixedBox(p, h, yaw, f) {
      const q = new K.Quaternion();
      q.setFromAxisAngle(new K.Vec3(0, 1, 0), -yaw);
      return fix(new K.Box(new K.Vec3(h[0], h[1], h[2])), p, f, W, q);
    },
    terrain(G, hole) {
      const n = G.n, m = [];
      for (let i = 0; i < n; i++) {
        const c = [];
        for (let j = 0; j < n; j++) {
          const jj = n - 1 - j;
          c.push(hole(G.x0 + i * G.cell, G.z0 + jj * G.cell) ? -30 : G.h[jj * n + i] + 20);
        }
        m.push(c);
      }
      const s = new K.Heightfield(m, { elementSize: G.cell }), q = new K.Quaternion();
      q.setFromAxisAngle(new K.Vec3(1, 0, 0), -Math.PI / 2);
      return fix(s, [G.x0, -20, G.z0 + (n - 1) * G.cell], 0.8, C, q);
    },
    removeFixed(b) {
      world.removeBody(b);
    },
    addBody(o) {
      const g = { prop: P, part: L, mover: M }[o.group || "prop"], mask = g === M ? P : g === L ? W | P | L : W | P | L | M, b = new K.Body({ mass: o.kin ? 0 : o.mass, type: o.kin ? K.Body.KINEMATIC : K.Body.DYNAMIC, material: mat(Math.sqrt(o.friction ?? 0.6)), linearDamping: o.lin ?? 0.05, angularDamping: Math.min(0.9, (o.ang ?? 0.25) * 0.5) });
      b.collisionFilterGroup = g;
      b.collisionFilterMask = mask;
      b.position.set(o.x, o.y, o.z);
      b.quaternion.set(o.q.x, o.q.y, o.q.z, o.q.w);
      for (const s of o.shapes) {
        const off = new K.Vec3(s.x || 0, s.y || 0, s.z || 0), q = new K.Quaternion();
        if (s.q) q.set(s.q.x, s.q.y, s.q.z, s.q.w);
        const add = (sh, p, gr, mk) => {
          sh.collisionFilterGroup = gr;
          sh.collisionFilterMask = mk;
          b.addShape(sh, p, q);
        };
        const both = (sh, p, n = 1) => {
          sh.share = n;
          sh.material = mat(Math.sqrt(f) / n);
          add(sh, p, g | C, mask | C);
        }, at = (x, y, z) => {
          const r = q.vmult(new K.Vec3(x, y, z));
          r.vadd(off, r);
          return r;
        }, f = o.friction ?? 0.6;
        if (s.t === "ball") both(new K.Sphere(s.r), off);
        else if (s.t === "capsule") {
          const n = Math.max(2, Math.ceil(s.hh * 2 / s.r) + 1);
          for (let i = 0; i < n; i++) both(new K.Sphere(s.r), at(0, -s.hh + 2 * s.hh * i / (n - 1), 0), n);
        } else {
          add(s.t === "cylinder" ? new K.Cylinder(s.r, s.r, s.hh * 2, 12) : new K.Box(s.t === "box" ? new K.Vec3(s.hx, s.hy, s.hz) : new K.Vec3(s.ex, s.ey, s.ez)), off, g, mask);
          for (const c of balls(s.t === "hull" ? { t: "box", hx: s.ex, hy: s.ey, hz: s.ez } : s)) {
            const b4 = new K.Sphere(c[3]);
            b4.share = 4;
            b4.material = mat(Math.sqrt(f) / 4);
            add(b4, at(c[0], c[1], c[2]), C, C);
          }
        }
      }
      world.addBody(b);
      return b;
    },
    removeBody(b) {
      world.removeBody(b);
    },
    setFriction(b, f) {
      b.material = mat(Math.sqrt(f));
      for (const s of b.shapes) if (s.share) s.material = mat(Math.sqrt(f) / s.share);
    },
    read(b, h) {
      h.pos.copy(b.position);
      h.quat.copy(b.quaternion);
      h.vel.copy(b.velocity);
      h.ang.copy(b.angularVelocity);
    },
    setPose(b, p, r) {
      b.position.copy(p);
      if (r) b.quaternion.copy(r);
      b.aabbNeedsUpdate = true;
      b.wakeUp();
    },
    setVel(b, v, w) {
      if (v) b.velocity.copy(v);
      if (w) b.angularVelocity.copy(w);
    },
    kinTo(b, p, r) {
      b.velocity.set((p.x - b.position.x) * 60, (p.y - b.position.y) * 60, (p.z - b.position.z) * 60);
      if (r) b.quaternion.copy(r);
    },
    impulse(b, x, y, z, px, py, pz) {
      b.wakeUp();
      v1.set(x, y, z);
      v2.set(px - b.position.x, py - b.position.y, pz - b.position.z);
      b.applyImpulse(v1, v2);
    },
    push(b, x, y, z) {
      const k = b.invMass;
      b.wakeUp();
      b.velocity.x += x * k;
      b.velocity.y += y * k;
      b.velocity.z += z * k;
    },
    twist(b, x, y, z) {
      v1.set(x, y, z);
      b.invInertiaWorld.vmult(v1, v2);
      b.angularVelocity.vadd(v2, b.angularVelocity);
    },
    sleep: (b) => b.sleep(),
    wake: (b) => b.wakeUp(),
    asleep: (b) => b.sleepState === 2,
    enable(b, on) {
      if (on && !b.world) world.addBody(b);
      else if (!on && b.world) world.removeBody(b);
    },
    ball(p, c, x, y, z) {
      const w = new K.Vec3(x, y, z), j = new K.PointToPointConstraint(p, p.pointToLocalFrame(w), c, c.pointToLocalFrame(w), 1e4);
      j.collideConnected = false;
      world.addConstraint(j);
      return j;
    },
    hinge(p, c, x, y, z, ax, ay, az) {
      const w = new K.Vec3(x, y, z), j = new K.HingeConstraint(p, c, { pivotA: p.pointToLocalFrame(w), pivotB: c.pointToLocalFrame(w), axisA: new K.Vec3(ax, ay, az), axisB: new K.Vec3(ax, ay, az), maxForce: 1e4, collideConnected: false });
      world.addConstraint(j);
      return j;
    },
    removeJoint(j) {
      world.removeConstraint(j);
    },
    step() {
      world.step(1 / 60);
    }
  };
}
export {
  createCannon
};
