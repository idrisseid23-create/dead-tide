// The eight panes at night, from inside: while the lamp is bright and close you cannot see out, only yourself, and how many of you there are.
//   makeGlass(ctx, tower) -> { update(dt, others), others (shown now), panes [k, k], on, reset() }
// How: he (and the ones who are only in the glass) live on layer 5, which the eye never draws. For the one or two panes he faces, the scene is
// drawn once more with the eye mirrored in that pane, layer 5 only, into a small picture; the pane's own material lays it over the dark (tower-mats.js ROOM_BACK).
// Every person in it is a real figure in the room, so the reflection is where it should be. Turn round and nobody is there.
import * as THREE from 'three'; import { TOP } from '../core/map.js';
const LAYER = 5, D = 2.57, DECK = TOP + 21.6, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const NX = [], NZ = []; for (let k = 0; k < 8; k++) { NX.push(Math.sin(k * Math.PI / 4)); NZ.push(-Math.cos(k * Math.PI / 4)); }

export function makeGlass(ctx, tower) {
  const S = ctx.state, P = S.player, R = ctx.renderer, U = tower?.mats?.U, api = { update() {}, reset() {}, others: 0, panes: [-1, -1], on: false, drawn: 0, people: [], rt: null }; if (!R || !U) return api;
  const cam = new THREE.PerspectiveCamera(), M = new THREE.Matrix4(), look = new THREE.Vector3(), eye = new THREE.Vector3(), head = new THREE.Vector3(), old = new THREE.Color(), rt = api.rt = [null, null], people = api.people; cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false; cam.layers.set(LAYER);
  let lit = false, gone = 0, lastX = 0, lastZ = 0, speed = 0, turn = 0;
  const low = () => ctx.quality?.name === 'low';

  function person(i) { // 0 is you. The rest wear the same coat
    if (people[i]) return people[i]; const h = ctx.sys.humans?.spawn?.('keeper', { pos: eye.set(0, DECK, 0), yaw: 0, lod: i || low() ? 1 : 0, seed: 11 + i * 7 }); if (!h) return null; h.root.traverse((o) => { o.layers.set(LAYER); if (o.isMesh) o.castShadow = false; }); h.play?.('stand', { loop: true, fade: 0 }); h.root.visible = false; h.at = null; people[i] = h; return h;
  }
  function lights() { lit = true; ctx.scene.traverse((o) => { if (o.isLight) o.layers.enable(LAYER); }); } // a light only counts for an eye that shares a layer with it
  function target(i) { const w = low() ? 256 : 448, h = Math.round(w * 9 / 16); if (!rt[i]) { rt[i] = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 }); rt[i].texture.name = 'pane ' + i; U[i ? 'tMirB' : 'tMirA'].value = rt[i].texture; } return rt[i]; }
  function mirror(i, k) { // draw layer 5 with the eye mirrored in pane k. The picture is flipped left to right as well, so that front faces stay front faces
    const c = ctx.camera, x = NX[k], z = NZ[k], t = target(i); M.set(1 - 2 * x * x, 0, -2 * x * z, 2 * D * x, 0, 1, 0, 0, -2 * x * z, 0, 1 - 2 * z * z, 2 * D * z, 0, 0, 0, 1);
    cam.matrixWorld.multiplyMatrices(M, c.matrixWorld); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(c.projectionMatrix); const e = cam.projectionMatrix.elements; e[0] = -e[0]; e[4] = -e[4]; e[8] = -e[8]; e[12] = -e[12]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const was = R.getRenderTarget(), sh = R.shadowMap, a = sh.autoUpdate, n = sh.needsUpdate, auto = ctx.scene.matrixWorldAutoUpdate, bg = ctx.scene.background, al = R.getClearAlpha(); R.getClearColor(old);
    sh.autoUpdate = false; sh.needsUpdate = false; ctx.scene.matrixWorldAutoUpdate = false; ctx.scene.background = null; R.setClearColor(0, 0); R.setRenderTarget(t); R.clear(true, true, false); R.render(ctx.scene, cam);
    R.setRenderTarget(was); R.setClearColor(old, al); ctx.scene.background = bg; ctx.scene.matrixWorldAutoUpdate = auto; sh.autoUpdate = a; sh.needsUpdate = n; api.drawn++;
  }
  function hide() { for (const h of people) if (h) h.root.visible = false; U.uMirK.value.set(-1, -1); api.panes[0] = api.panes[1] = -1; api.others = 0; }

  api.update = (dt, others = 0) => {
    const c = ctx.camera, L = S.lamp, inside = P.room === 'lamp' && Math.abs(P.y - DECK) < .6 && Math.hypot(c.position.x, c.position.z) < 2.5 && !L.beam.shaft, want = inside ? sm(.3, .8, L.shown ?? L.level) * (L.beam.held ? .22 : 1) * (1 - sm(0, .6, S.env?.dawn ?? 0)) : 0;
    U.uVeil.value += (want - U.uVeil.value) * Math.min(1, dt * 5); if (!inside) U.uVeil.value = 0; api.on = U.uVeil.value > .04;
    if (!api.on) { gone += dt; if (api.panes[0] >= 0 || people[0]?.root.visible) hide(); return; } gone = 0; if (!lit) lights();
    const me = person(0); if (!me) return; c.updateMatrixWorld(); eye.setFromMatrixPosition(c.matrixWorld); c.getWorldDirection(look);
    // him
    const mv = Math.hypot(P.x - lastX, P.z - lastZ) / Math.max(dt, .001); lastX = P.x; lastZ = P.z; speed += ((mv < 6 ? mv : 0) - speed) * Math.min(1, dt * 8); me.root.position.set(P.x, P.y, P.z); let d = P.yaw - turn; d = Math.atan2(Math.sin(d), Math.cos(d)); turn += d * Math.min(1, dt * 9); me.root.rotation.y = -turn; me.root.visible = true; const pn = speed > .25 ? 'walk' : 'stand'; if (me.pn !== pn) { me.pn = pn; me.play?.(pn, { loop: true, fade: .3 }); } head.copy(look).multiplyScalar(4).add(eye); me.look?.(head);
    // the two panes he faces most
    let a = -1, b = -1, da = .25, db = .25; for (let k = 0; k < 8; k++) { const f = (look.x * NX[k] + look.z * NZ[k]) / (Math.hypot(look.x, look.z) || 1); if (f > da) { b = a; db = da; a = k; da = f; } else if (f > db) { b = k; db = f; } } if (low()) b = -1;
    // the others: in a half ring at his back, and they do not move while he looks
    for (let i = 1; i < 6; i++) { const on = i <= others, h = on ? person(i) : people[i]; if (!h) continue; if (on && !h.at) { const at = Math.atan2(P.x, -P.z), s = i % 2 ? 1 : -1, w = at + s * (.42 + .36 * ((i - 1) >> 1)) + .05 * Math.sin(i * 7), r = 1.42 + .16 * (i % 3); h.at = { x: Math.sin(w) * r, z: -Math.cos(w) * r }; h.root.position.set(h.at.x, DECK, h.at.z); h.root.rotation.y = -(a >= 0 ? Math.atan2(NX[a], -NZ[a]) : at); h.play?.('stand', { loop: true, fade: 0 }); } else if (!on) h.at = null; h.root.visible = on; if (on) { head.set(P.x, P.y + 1.6, P.z); const k = a < 0 ? 0 : a, q = 2 * (D - head.x * NX[k] - head.z * NZ[k]); head.x += q * NX[k]; head.z += q * NZ[k]; h.look?.(head); } }   // they look at him the way he looks at himself: in the glass
    api.others = Math.min(5, others); api.panes[0] = a; api.panes[1] = b; U.uMirK.value.set(a, b); U.uMirP.value.copy(c.projectionMatrix);
    for (const h of people) if (h?.root.visible) h.root.updateMatrixWorld(true); if (a >= 0) mirror(0, a); if (b >= 0) mirror(1, b);
  };
  api.reset = () => { hide(); for (const h of people) if (h) h.at = null; U.uVeil.value = 0; };
  return api;
}
