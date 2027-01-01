// What you see of the drowned: a real person for each one on the sand or in a bunk, and a sheet for each one on a board.
//   makeView(ctx, api, house) -> { init(), add(b), drop(b), lose(b), pose(b), sign(b, s), update(dt), humanOf(b), sheets(what) }
// People come from ctx.sys.humans (one model per look: sailor1..6, maud, joss). A model that is not there falls back to one that is: see NEXT.
// Sheets: assets/models/sheets.glb (tools/blender/sheets.py), one draw call for each of: two shapes of cover, folded, wire, label.
import { PEOPLE } from './bodies-data.js';
import { addPoses } from './bodies-poses.js';
import { groundHeight } from '../world/ground.js';

const NEXT = ['sailor4', 'sailor1', 'sailor2', 'sailor3', 'sailor5', 'sailor6', 'joss'], FAR = 95;
const SHOWN = new Set(['washing', 'ashore', 'open', 'drag', 'bunk', 'named', 'saved', 'died']);

export function makeView(ctx, api, house) {
  const T = ctx.THREE, S = ctx.state, P = S.player, live = new Map(), v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), m4 = new T.Matrix4(), e = new T.Euler(0, 0, 0, 'YXZ'), sc = new T.Vector3(), cam = ctx.camera, fwd = new T.Vector3(); let sheets = null, sig = -1, slow = 0, clean = false, spread = false, holds = -1, clock = 0;
  const H = () => ctx.sys.humans, ground = (x, z) => house.inHouse(x, z, .2) ? 1.82 : ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z);
  const modelFor = (n) => H()?.has?.(n) ? n : NEXT.find(k => H()?.has?.(k)) || null;
  const inView = (x, y, z, wide = .35) => { v.set(x - cam.position.x, y - cam.position.y, z - cam.position.z); const d = v.length(); if (d < .01) return true; return v.dot(fwd) / d > wide && d < 60; };

  const FRONT = ['drowned', 'face_down', 'lie_front2'], BACK = ['back', 'lie_back2'];
  function poseName(b) {
    if (b.phase === 'drag') return 'lie_drag'; if (b.phase === 'saved') return 'curled'; if (b.phase === 'bunk' || b.phase === 'named') return b.who % 3 ? 'lie_line' : 'hands_folded';
    if (b.face !== 'up') return b.who === 13 ? 'joss' : FRONT[b.id % 3]; if (b.kind === 'survivor') return 'curled'; if (b.who === 12) return 'hands_folded'; return BACK[b.id % 2];
  }
  // Put the person where the body is. settle() lays chest, head and limbs on the sand; it is not cheap, so only when a body comes to rest.
  function lay(o, name, fade) {
    const b = o.b, h = o.h; if (o.limp) { o.limp = false; h.ragdoll(false); } o.name = name; h.yaw = b.yaw; h.root.position.set(b.x, b.y, b.z); h.root.quaternion.setFromAxisAngle(UP, -h.yaw);
    const flat = b.phase === 'bunk' || b.phase === 'named' || b.phase === 'saved', G = flat ? () => b.y : ground; h.pose(name); try { h.settle(G, { sink: flat ? .035 : .022, tilt: !flat }); } catch (x) { if (!o.warned) { o.warned = true; console.warn('[bodies] could not settle', h.name, x); } h.root.position.y = b.y - .78 * h.size; }
    o.lift = h.root.position.y - b.y; o.tilt.copy(h.root.quaternion); if (fade) { /* the turn itself is hidden by your own arms and the sheet of water running off him */ }
  }
  function make(b) {
    const n = modelFor(b.model); if (!n) return null; const h = H().spawn(n, { pos: v.set(b.x, b.y, b.z), yaw: b.yaw, lod: 1, seed: b.id * 97 + b.who, skin: b.kind === 'survivor' ? 'live' : 'dead' }); if (!h) return null;
    const o = { b, h, name: '', lift: 0, tilt: new T.Quaternion(), going: 0, was: b.phase, jaw: 0, stir: 0, roll: 0, eyes: false, warned: false }; h.root.name = 'body ' + b.id; live.set(b.id, o); lay(o, poseName(b)); if (b.dropped > ctx.time.now - .6) { /* out of a Hermit's arms */ h.root.position.set(b.x, b.y + .12, b.z); h.root.quaternion.setFromAxisAngle(UP, -b.yaw); h.pose('limp'); slump(o); } return o;
  }
  // Let go of him and he goes down like what he is: a real ragdoll, up metres above where he would lie. He stays as he falls until a hand moves him again.
  function slump(o, up = 0) { const h = o.h; if (o.limp || !h.ragdoll || !ctx.sys.physics?.ragdoll) return; h.root.visible = true; h.root.position.y += up; h.root.updateMatrixWorld(true); o.limp = !!h.ragdoll(true, { mass: 82, damp: 1.15 }); }
  const end = (o) => { o.h.dispose(); live.delete(o.b.id); };

  const view = {
    live, humanOf: (b) => b ? live.get(b.id)?.h ?? null : null,
    async init() {
      addPoses(H()?.POSES); const names = [...new Set(PEOPLE.filter(p => !p.special).map(p => p.model))]; await H()?.load?.(names);
      const g = await ctx.assets.model('sheets'); if (!g) return; const geo = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) geo[o.name] = o.geometry; });
      const cloth = ctx.assets.material('cloth', { vertexColors: true, side: T.DoubleSide, metalness: 0, color: 0x757b75, name: 'sheet' }), wire = new T.MeshStandardMaterial({ name: 'wire', color: 0x6c6a66, roughness: .5, metalness: .8, vertexColors: true }), card = new T.MeshStandardMaterial({ name: 'label', color: 0xa8a393, roughness: .9, vertexColors: true, side: T.DoubleSide });
      cloth.metalnessMap = null; sheets = { cloth }; const mk = (k, name, mat) => { if (!geo[name]) return; const i = sheets[k] = new T.InstancedMesh(geo[name], mat, 24); i.name = name; i.count = 0; i.castShadow = k !== 'label'; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(T.DynamicDrawUsage); ctx.scene.add(i); };
      mk('a', 'sheet_a', cloth); mk('b', 'sheet_b', cloth); mk('folded', 'sheet_folded', cloth); mk('tie', 'sheet_tie', wire); mk('label', 'sheet_label', card);
    },
    add() {}, // made in update(), when it is near enough to matter
    drop(b) { const o = live.get(b.id); if (o) end(o); sig = -1; },
    lose(b) { const o = live.get(b.id); if (o) { o.going = .001; o.sea = o.was === 'ashore' || o.was === 'washing'; } sig = -1; },
    pose(b) { const o = live.get(b.id); if (!o) return; if (b.phase === 'carried') { o.h.root.visible = false; return; } if (b.phase === 'open' && o.name === 'lie_drag' && o.was === 'drag') { o.name = ''; o.roll = 0; slump(o, .02); return; } lay(o, poseName(b), true); o.roll = b.phase === 'open' ? .5 : 0; },
    sign(b, s) { const o = live.get(b.id); if (!o) return; const h = o.h;
      if (s === 'fingers') { if (H().CLIPS?.finger_curl) h.play('finger_curl', { loop: false, fade: .4 }); else if (h.A?.hand) { h.old.copy(h.now); h.A.hand('R', 'grip', .8); h.fade = 2.4; h.fadeT = 0; h.dirty = true; } }
      else if (s === 'chest') o.stir = 1.6; else if (s === 'keeper') o.jaw = 1.1; else if (s === 'cough') { o.stir = 1.1; o.jaw = .5; }
    },
    sheets(what) { if (what === 'clean') clean = true; else if (what === 'dirty') clean = false; else if (what === 'reflection') { spread = true; sig = -1; } if (sheets?.cloth) sheets.cloth.color.set(clean ? 0xa9b0ab : 0x757b75); },
    holdTag() { const s = S.run.stored; for (let i = s.length - 1; i >= 0; i--) if (s[i].logged && !s[i].gone && s[i].n) { holds = s[i].slab; sig = -1; return true; } return false; },
    update(dt) {
      cam.getWorldDirection(fwd); clock += dt; slow -= dt; const B = S.bodies, C = cam.position;
      if (slow <= 0) { slow = .25; for (let i = 0; i < B.length; i++) { const b = B[i]; if (!live.has(b.id) && SHOWN.has(b.phase) && Math.hypot(b.x - C.x, b.z - C.z) < FAR) make(b); } }
      for (const o of live.values()) {
        const b = o.b, h = o.h, r = h.root, d = Math.hypot(b.x - C.x, b.y - C.y, b.z - C.z);
        if (o.going) { // gone. The sea takes back what it brought; anyone else is simply not there the next time you look
          o.going += dt; if (o.sea) { const k = o.going / 7; r.position.x = b.x + k * k * 9; r.position.y = b.y + o.lift - k * k * 1.5 + Math.sin(k * 9) * .05; r.rotateY(dt * .09); if (k >= 1) { end(o); } } else if (!inView(b.x, b.y, b.z, .2)) end(o); continue;
        }
        if (b.phase === 'slab' || b.phase === 'logged') { end(o); sig = -1; continue; } if (b.phase === 'worn') { end(o); continue; } if (b.phase === 'carried') { r.visible = false; continue; }
        r.visible = d < FAR + 10; if (!r.visible) { if (d > FAR + 25) end(o); continue; }
        h.setLOD(d < 6 ? 0 : d < 20 ? 1 : 2);
        if (b.phase !== o.was) { const a = o.was; o.was = b.phase; if (a === 'washing' || a === 'carried' || b.phase === 'named' && a !== 'bunk') lay(o, poseName(b)); if (a === 'carried' && b.phase === 'died') slump(o, .8); }
        if (b.phase === 'washing') { // rides in on the wash, rocking, legs last
          const sea = Math.sin(clock * 1.9 + b.id) * .5 + Math.sin(clock * 1.2) * .5, f = Math.min(1, Math.max(0, (b.x - b.x1) / 4)); r.position.set(b.x, b.y + o.lift + f * .03 * sea, b.z); q.setFromEuler(e.set(.05 * sea * f, 0, .12 * f * Math.sin(clock * 1.4 + b.id))); r.quaternion.copy(o.tilt).multiply(q);
        } else if (b.phase === 'drag') { // follows your hand; heels stay low
          h.yaw = b.yaw; const s = .6, fx = Math.sin(b.yaw), fz = -Math.cos(b.yaw), pit = Math.atan2(ground(b.x + fx * s, b.z + fz * s) - ground(b.x - fx * s, b.z - fz * s), s * 2), g = Math.min(1, dt * 10), jog = Math.min(1, Math.hypot(P.vx || 0, P.vz || 0)) * Math.sin(clock * 6.5);
          q.setFromEuler(e.set(pit + .05, -h.yaw, jog * .025)); r.quaternion.slerp(q, g); r.position.set(b.x, b.y + o.lift + .05, b.z);
        } else if (o.roll > 0 && !o.limp) { // turned over by the shoulder: the last of the turn is seen, the first is under your hands
          o.roll = Math.max(0, o.roll - dt); const k = o.roll / .5; q.setFromAxisAngle(w.set(0, 0, 1), k * k * .85); r.quaternion.copy(o.tilt).multiply(q); r.position.set(b.x, b.y + o.lift + k * .05, b.z);
        }
        life(o, b, h, d, dt);
      }
      board();
    },
  };

  // The little things. Nothing here is announced: the words on the screen come from the checks, and this is only what a careful eye would catch.
  function life(o, b, h, d, dt) {
    if (b.held > 0 && h.reach) { h.reach('R', w.set(P.x, P.y + .1, P.z), .96); o.held = true; } else if (o.held) { o.held = false; h.reach('R', null); lay(o, poseName(b)); }
    if (d < 9 && b.rolled) {
      if (b.kind === 'grabber' && !b.quiet) { w.copy(api.look?.light || cam.position); o.look ??= w.clone(); o.look.lerp(w, Math.min(1, dt * 1.1)); h.eyes(o.look); o.eyes = true; }            // late
      else if (b.kind === 'survivor') { if (!h.breath && b.phase !== 'died') h.breath = .5; } else if (o.eyes) { o.eyes = false; h.eyes(null); }
    }
    if (b.phase === 'died' && h.breath) h.breath = 0; if (b.phase === 'saved' && !h.breath) h.breath = .8;
    if (o.stir > 0) { o.stir -= dt; h.breath = o.stir > 0 ? 1.6 : b.kind === 'survivor' ? .5 : 0; if (o.stir <= 0) h.dirty = true; }
    if (o.jaw > 0) { o.jaw -= dt; h.jaw(o.jaw > 0 ? .25 + .3 * Math.abs(Math.sin(o.jaw * 9)) : .15); }
  }

  // The boards: only written again when something about them has changed.
  function board() {
    if (!sheets) return; const near = Math.hypot(cam.position.x - 35, cam.position.z + 9) < 42; for (const k of ['a', 'b', 'folded', 'tie', 'label']) if (sheets[k]) sheets[k].visible = near; if (!near) return;
    const s = S.run.stored; let n = s.length * 1e6 + (S.run.deaths === 0 ? 7 : 0); for (let i = 0; i < s.length; i++) n += (s[i].slab + 1) * (1 + (s[i].gone ? 1000 : 0) + (s[i].tied ? 100 : 0) + (s[i].lifted ? 40 : 0) + (s[i].logged ? 10 : 0)) * (i + 3); if (n === sig) return; sig = n;
    const c = { a: 0, b: 0, folded: 0, tie: 0, label: 0 }, put = (k, t, dx, dy, dz, yaw, kx = 1, ky = 1, kz = 1) => { const i = sheets[k]; if (!i || c[k] >= 24) return; const s0 = Math.sin(t.yaw), c0 = Math.cos(t.yaw); v.set(t.x + dx * c0 - dz * s0, t.y + dy, t.z + dx * s0 + dz * c0); q.setFromAxisAngle(UP, -(t.yaw + yaw)); i.setMatrixAt(c[k]++, m4.compose(v, q, sc.set(kx, ky, kz))); }, t = { x: 0, y: 0, z: 0, yaw: 0 };
    for (const o of s) {
      house.at(o.slab, t); const r = (o.n * 37 + o.slab * 11) % 17 / 17; if (o.gone) { put('folded', t, .02, .0, -.05, r * .1 - .05); continue; }
      const short = o.kind === 'hermit' && !o.n ? .74 : .97 + r * .05; put((o.n + o.slab) % 2 ? 'a' : 'b', t, 0, 0, short < .9 ? -.25 : 0, (r - .5) * .05, .96 + r * .07, .94 + ((r * 7) % 1) * .12, short); if (o.tied) put('tie', t, 0, .008, 0, 0, 1, 1.03, 1); if (o.logged && o.n) holds === o.slab ? put('label', t, -.02, .235, -.2, 1.9) : put('label', t, .1, .1, .93, r - .5);
    }
    if (S.run.deaths === 0) { house.at(23, t); spread ? put('b', t, 0, 0, 0, .03, 1, .16, 1) : put('folded', t, 0, 0, .1, .04); }        // one place kept free, with its sheet laid ready
    for (const k in c) if (sheets[k]) { sheets[k].count = c[k]; sheets[k].instanceMatrix.needsUpdate = true; }
  }
  return view;
}
