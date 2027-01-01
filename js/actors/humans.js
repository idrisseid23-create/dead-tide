// People: loads models, makes Human objects, updates them.
// API: spawn(name, {pos, yaw, lod, seed, skin, lying, breath, sway, blinks}) -> Human (INTERFACES.md), null while its model is missing.
//      load(names) -> Promise, has(name), live[], POSES, CLIPS. Extra on a Human: ground(y|fn) rests it on the sand, reach(side, pos|null),
//      plant(side, pos|null), settle(fn), hideHead(on), face(morph, 0..1), speaker = 'silas' (jaw follows the voice), breath, sway, twitch.
//      pose(name) also takes a clip name. play(clip, {rate}) runs a walking clip on the spot at rate m/s; otherwise steps follow how far the root moves.
//      Sitting poses put the root on the seat. Lying poses point the head along yaw. jackets: false hides Maud's life jackets. dry: true is cloth that was never wet.
//      Joss's button: pose, then h.A.hand('L', 'flat', 1); h.dirty = true opens the fist and shows it.
//      'wick' gives a cat (humans-cat.js: sit, stand, walk, run, loaf, sleep, arch, groom, hiss(), look(pos)). 'tangle' gives five sailors in a net (humans-tangle.js).
import { createHumanMaterials } from './humans-mat.js';
import { createHumanClass } from './humans-human.js';
import { POSES, CLIPS } from './humans-pose.js';
import { createTangle, TANGLE_MEN } from './humans-tangle.js';
import { createCatClass } from './humans-cat.js';

// what each person does when left alone. blinks: seconds between blinks, 0 never. speaker: whose voice moves the jaw.
const LIVING = { breath: .8, sway: .7, blinks: 3.6, lids: .1 }, WHO = {
  pell: { ...LIVING, speaker: 'pell' }, silas: { breath: .35, sway: .25, blinks: 41, lids: -.08, speaker: 'silas' }, june: { sway: .5, lids: .08, speaker: 'june' }, annie: { sway: .3, lids: .05, speaker: 'annie' },
  passenger: { sway: .08, lids: .02, speaker: 'passenger', dry: true, skin: 'live_dry' }, crowe: { breath: .5, sway: .3, lids: .2, speaker: 'crowe' }, climber: { idle: 'limp', twitch: .35, sway: .6 }, diver: { idle: 'limp', sway: 1 }, bloated: { idle: 'limp', sway: 1.2 }, hermit: { idle: 'limp' }, tangle: { idle: 'limp' },
};
// On a first visit only these are waited for. The rest arrive while the title is up.
const FIRST = ['joss', 'keeper'], LATER = ['pell', 'maud', 'annie', 'sailor1', 'sailor2', 'sailor3', 'sailor4', 'sailor5', 'sailor6', 'climber', 'silas', 'june', 'passenger', 'bloated', 'hermit', 'crowe', 'diver', 'tangle', 'wick'];

// A man made to the height the plan gives him: every bone and its bind closer by the same share, so that all lengths read from the bones follow.
const TALL = { crowe: 2.7 }; function fit(scene, tall) {
  let k = 0; scene.traverse(o => { if (!k && o.userData.height) { k = tall / o.userData.height; o.userData.height = tall; } }); if (!k || Math.abs(k - 1) < .005) return; const done = new Set();
  scene.traverse(o => { if (o.isBone) o.position.multiplyScalar(k); if (o.isSkinnedMesh) for (const m of o.skeleton.boneInverses) if (!done.has(m)) { done.add(m); const a = m.elements; for (let c = 0; c < 16; c += 4) for (let r = 0; r < 3; r++) a[c + r] *= k; } });
}

export default function create(ctx) {
  const mats = createHumanMaterials(ctx), Human = createHumanClass(ctx, mats), models = new Map(), live = [], one = (n, o) => { const g = models.get(n)?.g; return g ? new (n === 'wick' ? Cat : Human)(n, g, o) : null; }, Cat = createCatClass(ctx, mats), Tangle = createTangle(ctx, mats, one);
  const api = {
    mats, live, POSES, CLIPS,
    async init() { if (!ctx.renderer) return; await api.load(FIRST); if (!ctx.flags.only) (async () => { for (const n of LATER) await api.load(n); })(); },
    async load(names) { await Promise.all([].concat(names).flatMap(n => n === 'tangle' ? TANGLE_MEN : n).map(n => { let p = models.get(n); if (!p) { const e = { g: null }; p = e.wait = ctx.assets.model(n).then(g => { if (g && TALL[n]) fit(g.scene, TALL[n]); e.g = g; }, () => {}); models.set(n, e); } return p.wait || p; })); },
    has: (n) => n === 'tangle' ? TANGLE_MEN.some(m => models.get(m)?.g) : !!models.get(n)?.g,
    spawn(name, { pos, yaw = 0, lod, ...o } = {}) {
      if (!api.has(name)) return null; const h = name === 'tangle' ? new Tangle({ lod: lod ?? 1, ...o }) : one(name, { ...WHO[name], lod: lod ?? 0, ...o }); h.autoLOD = lod === undefined; h.speaker = o.speaker ?? WHO[name]?.speaker ?? null; h.twitch = o.twitch ?? WHO[name]?.twitch ?? 0; if (name !== 'keeper') for (const m of h.men || [h]) m.limit = o.limit ?? 900;      // the keeper's own hands stay as quick as yours
      if (pos) h.root.position.copy(pos); h.yaw = yaw; h.root.rotation.y = -yaw; h.was.copy(h.root.position); ctx.scene.add(h.root); if (o.lying) h.pose('drowned'); live.push(h); return h;
    },
    // near people move every frame, those past 12 m at 30 Hz, past 25 m at 15 Hz
    update(dt) {
      const now = ctx.time.now, c = ctx.camera?.position; for (let i = live.length - 1; i >= 0; i--) {
        const h = live[i]; if (h.dead) { live.splice(i, 1); continue; } if (!h.root.visible) continue; h.wait = (h.wait || 0) + dt; const d = c ? c.distanceTo(h.root.position) : 0; if (h.autoLOD) h.setLOD(d < 6 ? 0 : d < 20 ? 1 : 2); if (h.wait + 1e-4 < (d < 12 ? 0 : d < 25 ? .033 : .066)) continue; h.update(h.wait, now); h.wait = 0;
      }
    },
  };
  return api;
}
