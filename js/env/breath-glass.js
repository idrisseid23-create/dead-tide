// The windows of the tower fog from inside when it is cold out: a grey bloom that starts in the corners, runs in drops, and comes at once where
// he breathes on it. A sleeve clears an arc of it, and it creeps back in about a minute.
// createBreathGlass(ctx) -> { panes [{room, side, fog 0..1, clear 0..1, mask}], of(room, side), wipe(pane), want() fog the cold would make now }
// Two planes only: they move to the two windows of the room he is in. Wipes live in a 24 x 40 mask for each window.
import * as THREE from 'three'; import { TOP } from '../core/map.js';
const ROOMS_ = ['kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service'], MW = 24, MH = 40, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function createBreathGlass(ctx) {
  const S = ctx.state, P = S.player, W = S.weather, panes = []; let meshes = null, shown = '', acc = 0, run = 0; const uT = { value: 0 }, v = new THREE.Vector3();
  const want = () => clamp((10.5 - W.temp) / 7) * (.72 + .28 * W.wet);
  const near = (p) => Math.hypot(P.x - p.at.x, P.z - p.at.z);
  function wipe(p) { // one sweep of the forearm: an arc from low left to high right, and back a hand lower
    const M = p.mask, hit = (u, w, r) => { for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const d = Math.hypot((i + .5) / MW - u, ((j + .5) / MH - w) * 1.45); if (d < r) M[j * MW + i] = Math.max(M[j * MW + i], 1 - Math.max(0, d / r - .72) / .28); } };
    for (let k = 0; k <= 22; k++) { const a = k / 22, u = .16 + .68 * a, w = .60 + .13 * Math.sin(a * 3.1) + .03 * Math.sin(a * 17); hit(u, w, .15); if (k > 3 && k < 20) hit(u + .02, w - .2 + .02 * Math.sin(a * 9), .13); } p.dirty = true; p.wiped = ctx.time.now; ctx.sys.audio?.play?.('wipe', { pos: p.at, gain: .5, rate: .85 }); ctx.bus.emit('glass:wipe', { room: p.room, side: p.side });
  }
  const api = {
    panes, want, wipe, of: (room, side) => panes.find(p => p.room === room && p.side === side) || null,
    clear(p) { let s = 0; for (const m of p.mask) s += m; return s / p.mask.length; },
    init() {
      const T = ctx.sys.tower; for (let r = 0; r < ROOMS_.length; r++) for (const side of ['a', 'b']) { const a = T?.anchor?.(`window_${ROOMS_[r]}_${side}`, new THREE.Vector3()), o = T?.object?.(`win_${ROOMS_[r]}_${side}`); if (!a) continue; const at = a.clone(), g = o ? o.getWorldPosition(new THREE.Vector3()) : at.clone().multiplyScalar(1.2); g.y = at.y; const n = Math.hypot(g.x, g.z), q = { room: ROOMS_[r], side, at, x: g.x * (1 - .035 / n), y: at.y, z: g.z * (1 - .035 / n), yaw: Math.atan2(-g.x, -g.z), fog: 0, mask: new Float32Array(MW * MH), dirty: true, wiped: -99 }; panes.push(q);
        ctx.sys.interact?.add?.({ id: `glass.wipe.${q.room}.${side}`, pos: at, radius: 1.15, label: 'Wipe the glass', hold: .9, hand: 'R', behind: 1.1, when: () => P.room === q.room && q.fog > .3 && ctx.time.now - q.wiped > 20 && !P.carry, use() { wipe(q); } }); }
      if (!ctx.renderer || !panes.length) return; const g = new THREE.PlaneGeometry(.80, 1.20), tex = []; meshes = [0, 1].map(i => { const d = new THREE.DataTexture(new Uint8Array(MW * MH), MW, MH, THREE.RedFormat); d.magFilter = d.minFilter = THREE.LinearFilter; tex.push(d);
        const m = new THREE.MeshStandardMaterial({ name: 'breath on glass', color: 0x9fa9a8, roughness: 1, metalness: 0, transparent: true, depthWrite: false }); const u = { uMask: { value: d }, uFogG: { value: 0 }, uSeed: { value: 0 } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { uGT: uT }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vQ; uniform sampler2D uMask; uniform float uFogG,uSeed,uGT; float gH(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5); } float gN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gH(i),gH(i+vec2(1.,0.)),f.x),mix(gH(i+vec2(0.,1.)),gH(i+1.),f.x),f.y); }
float runs(vec2 q,float n){ float c=floor(q.x*n), h=gH(vec2(c,uSeed+3.)); if(h<.62) return 0.; float x=(fract(q.x*n)-.5)*2.+.35*sin(q.y*21.+h*40.), head=fract(h*7.-uGT*(.006+.010*fract(h*31.))); float y=q.y-head; return smoothstep(.34,.12,abs(x))*step(0.,y)*smoothstep(.75,.0,y); }`)
            .replace('#include <map_fragment>', `{ vec2 q=vQ; float cor=length(max(abs(q*2.-1.)-.35,0.)), n=gN(q*vec2(7.,10.)+uSeed)*.5+gN(q*vec2(19.,27.)+uSeed*3.)*.3+gN(q*vec2(90.,130.))*.2; float a=smoothstep(0.,1.,uFogG*1.35-(1.-cor)*.35*(1.-uFogG)+(n-.5)*.35); float w=texture2D(uMask,q).r; w=smoothstep(.35,.62,w+(gN(q*vec2(60.,9.))-.5)*.3);
  float r=max(runs(q,23.),runs(q+.37,37.))*smoothstep(.35,.8,uFogG); a*=1.-.94*w; a*=1.-.78*r; a*=1.-.85*max(smoothstep(.033,.023,abs(q.x-.494)),smoothstep(.026,.018,abs(q.y-.487))); /* the glazing bars stand in front of the glass */ float rim=w*(1.-w)*4.; a+=rim*.12*uFogG; diffuseColor.a=clamp(a*.62,0.,.62); if(diffuseColor.a<.004) discard; }`); }; m.customProgramCacheKey = () => 'breathglass2';
        const o = new THREE.Mesh(g, m); o.name = 'glass fog'; o.visible = false; o.renderOrder = 4; o.receiveShadow = true; o.userData.thin = false; o.userData.u = u; ctx.scene.add(o); return o; });
    },
    reset() { const k = want(); for (const p of panes) { p.fog = k * .8; p.mask.fill(0); p.dirty = true; p.wiped = -99; } },
    fixed(dt) {
      acc += dt; if (acc < .2) return; const h = acc; acc = 0; const k = want(); for (let i = 0; i < panes.length; i++) { const p = panes[i]; if (p.room !== P.room) { p.fog += (k * .85 - p.fog) * h / 70; continue; } const d = near(p), face = Math.sin(P.yaw) * (p.x - P.x) - Math.cos(P.yaw) * (p.z - P.z), breath = d < 1 && face > 0 ? 1 - d : 0; // his own breath on it
        const goal = Math.min(1, k * (1 + breath * .9) + (k > .05 ? breath * .25 : 0)); p.fog += (goal - p.fog) * h / (goal < p.fog ? 60 : breath > .1 ? 9 : 45); const back = h / 75 * (.3 + k) * (1 + breath * 1.5); const M = p.mask; for (let n = 0; n < M.length; n++) if (M[n] > 0) { M[n] = Math.max(0, M[n] - back); p.dirty = true; } }
    },
    update() {
      if (!meshes) return; const room = P.room, on = ROOMS_.includes(room); uT.value = ctx.time.now % 2000; if (!on) { if (shown) { meshes[0].visible = meshes[1].visible = false; shown = ''; } return; }
      for (let i = 0, n = 0; i < panes.length && n < 2; i++) { const p = panes[i]; if (p.room !== room) continue; const o = meshes[n++], u = o.userData.u; if (shown !== room) { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.yaw, 0); o.updateMatrixWorld(); u.uSeed.value = i * 3.7; p.dirty = true; } u.uFogG.value = p.fog; o.visible = p.fog > .03; if (p.dirty) { const d = u.uMask.value, a = d.image.data; for (let k = 0; k < a.length; k++) a[k] = p.mask[k] * 255; d.needsUpdate = true; p.dirty = false; } } shown = room;
    },
  };
  return api;
}
