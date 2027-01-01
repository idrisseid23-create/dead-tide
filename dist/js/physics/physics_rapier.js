import "../core/part-M3WFDSJA.js";

// js/physics/physics_rapier.js
var GROUPS = { world: 1 << 16 | 65535, prop: 2 << 16 | 65535, part: 4 << 16 | 7, mover: 8 << 16 | 2 };
async function createRapier() {
  const mod = await import("rapier"), R = mod.default?.World ? mod.default : mod;
  await (mod.init || mod.default)();
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 60;
  world.numSolverIterations = 6;
  const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }, A = (x, y, z) => {
    a.x = x;
    a.y = y;
    a.z = z;
    return a;
  }, B = (x, y, z) => {
    b.x = x;
    b.y = y;
    b.z = z;
    return b;
  }, Q = (o) => {
    q.x = o.x;
    q.y = o.y;
    q.z = o.z;
    q.w = o.w;
    return q;
  };
  const fixed = (d, f) => world.createCollider(d.setFriction(f ?? 0.7).setRestitution(0.05).setCollisionGroups(GROUPS.world));
  const inv = (r, v) => {
    const x = -r.x, y = -r.y, z = -r.z, w = r.w, ix = w * v.x + y * v.z - z * v.y, iy = w * v.y + z * v.x - x * v.z, iz = w * v.z + x * v.y - y * v.x, iw = -x * v.x - y * v.y - z * v.z;
    return { x: ix * w + iw * -x + iy * -z - iz * -y, y: iy * w + iw * -y + iz * -x - ix * -z, z: iz * w + iw * -z + ix * -y - iy * -x };
  };
  const local = (bd, x, y, z) => {
    const t = bd.translation();
    return inv(bd.rotation(), { x: x - t.x, y: y - t.y, z: z - t.z });
  };
  return {
    name: "rapier",
    world,
    fixedMesh: (pos, idx, f) => fixed(R.ColliderDesc.trimesh(pos, idx), f),
    fixedBox: (p, h, yaw, f) => fixed(R.ColliderDesc.cuboid(h[0], h[1], h[2]).setTranslation(p[0], p[1], p[2]).setRotation({ x: 0, y: Math.sin(-yaw / 2), z: 0, w: Math.cos(yaw / 2) }), f),
    terrain(G, hole) {
      const n = G.n, h = new Float32Array(n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) h[i * n + j] = hole(G.x0 + i * G.cell, G.z0 + j * G.cell) ? -30 : G.h[j * n + i];
      const s = (n - 1) * G.cell;
      return fixed(R.ColliderDesc.heightfield(n - 1, n - 1, h, { x: s, y: 1, z: s }).setTranslation(G.x0 + s / 2, 0, G.z0 + s / 2), 0.8);
    },
    removeFixed(c) {
      world.removeCollider(c, true);
    },
    addBody(o) {
      const d = o.kin ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.dynamic();
      d.setTranslation(o.x, o.y, o.z).setRotation(Q(o.q)).setLinearDamping(o.lin ?? 0.05).setAngularDamping(o.ang ?? 0.25).setCcdEnabled(!!o.ccd);
      if (o.iters) d.setAdditionalSolverIterations(o.iters);
      const bd = world.createRigidBody(d);
      let vol = 0;
      for (const s of o.shapes) vol += s.vol;
      for (const s of o.shapes) {
        const c = s.t === "box" ? R.ColliderDesc.roundCuboid(Math.max(4e-3, s.hx - 8e-3), Math.max(4e-3, s.hy - 8e-3), Math.max(4e-3, s.hz - 8e-3), 8e-3) : s.t === "ball" ? R.ColliderDesc.ball(s.r) : s.t === "capsule" ? R.ColliderDesc.capsule(s.hh, s.r) : s.t === "cylinder" ? R.ColliderDesc.cylinder(s.hh, s.r) : R.ColliderDesc.convexHull(s.pts) || R.ColliderDesc.ball(0.1);
        c.setTranslation(s.x || 0, s.y || 0, s.z || 0);
        if (s.q) c.setRotation(s.q);
        c.setMass(Math.max(1e-4, o.mass * s.vol / vol)).setFriction(o.friction ?? 0.6).setRestitution(o.bounce ?? 0.1).setCollisionGroups(GROUPS[o.group || "prop"]);
        world.createCollider(c, bd);
      }
      return bd;
    },
    removeBody(bd) {
      world.removeRigidBody(bd);
    },
    setFriction(bd, f) {
      for (let i = 0; i < bd.numColliders(); i++) bd.collider(i).setFriction(f);
    },
    read(bd, h) {
      bd.translation(h.pos);
      bd.rotation(h.quat);
      bd.linvel(h.vel);
      bd.angvel(h.ang);
    },
    setPose(bd, p, r) {
      bd.setTranslation(p, true);
      if (r) bd.setRotation(Q(r), true);
    },
    setVel(bd, v, w) {
      if (v) bd.setLinvel(v, true);
      if (w) bd.setAngvel(w, true);
    },
    kinTo(bd, p, r) {
      bd.setNextKinematicTranslation(p);
      if (r) bd.setNextKinematicRotation(Q(r));
    },
    impulse(bd, x, y, z, px, py, pz) {
      bd.applyImpulseAtPoint(A(x, y, z), B(px, py, pz), true);
    },
    push(bd, x, y, z) {
      bd.applyImpulse(A(x, y, z), true);
    },
    twist(bd, x, y, z) {
      bd.applyTorqueImpulse(A(x, y, z), true);
    },
    sleep: (bd) => bd.sleep(),
    wake: (bd) => bd.wakeUp(),
    asleep: (bd) => bd.isSleeping(),
    enable: (bd, on) => bd.setEnabled(on),
    ball(p, c, x, y, z) {
      const j = world.createImpulseJoint(R.JointData.spherical(local(p, x, y, z), local(c, x, y, z)), p, c, true);
      j.setContactsEnabled(false);
      return j;
    },
    hinge(p, c, x, y, z, ax, ay, az, min, max) {
      const j = world.createImpulseJoint(R.JointData.revolute(local(p, x, y, z), local(c, x, y, z), { x: ax, y: ay, z: az }), p, c, true);
      j.setContactsEnabled(false);
      j.setLimits(min, max);
      j.hardLimits = true;
      return j;
    },
    // both bodies must be unturned when it is made
    removeJoint(j) {
      world.removeImpulseJoint(j, true);
    },
    step() {
      world.step();
    }
  };
}
export {
  createRapier
};
