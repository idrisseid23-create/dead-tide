// People: loads models, makes Human objects, updates them. API: spawn(name, {pos, yaw, lod}) -> Human (see INTERFACES.md).
import { createHumanMaterials } from './humans-mat.js';
import { createHumanClass } from './humans-human.js';
import { POSES, CLIPS } from './humans-pose.js';
export default function create(ctx) {
  const mats = createHumanMaterials(ctx), Human = createHumanClass(ctx, mats), models = new Map(), live = []; let acc = 0;
  const api = {
    mats, live, POSES, CLIPS,
    async load(names) { await Promise.all([].concat(names).map(async n => { if (!models.has(n)) models.set(n, await ctx.assets.model(n)); })); },
    has: (n) => !!models.get(n),
    spawn(name, { pos, yaw = 0, lod = 0, ...o } = {}) {
      const g = models.get(name); if (!g) return null; const h = new Human(name, g, { lod, ...o }); if (pos) h.root.position.copy(pos); h.yaw = yaw; h.root.rotation.y = -yaw; ctx.scene.add(h.root); live.push(h); return h;
    },
    update(dt) { const now = ctx.time.now; for (let i = live.length - 1; i >= 0; i--) { const h = live[i]; if (h.dead) { live.splice(i, 1); continue; } h.update(dt, now); } },
  };
  return api;
}
