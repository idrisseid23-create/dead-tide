// More of the keeper's body: the coat (it swings, gets wet, shines and drips), hands that grow old (Ending 1), Captain Crowe's hand bell (Ending 2).
// createMore(ctx) -> dress(human) gives him his own copies of the coat, cloth and skin materials; sway(x, z, ripple) metres at the hem; frame(dt, yaw) wetness and drips;
// age(k 0..1 | null) thins and pales the hands; rail(eye, yaw) a brass rail under his hands, returns it; makeBell() the bell, mouth along +Y
import * as THREE from 'three';
export function createMore(ctx) {
  const P = ctx.state.player, wet = { value: .3 }, swing = { value: new THREE.Vector3() }, v = new THREE.Vector3(), own = [], skin = []; let bones = null, dripT = 1, seed = 9, rail = null, aged = null, n = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const M = {
    wet, get aged() { return aged; },
    dress(human) {
      const made = new Map(); bones = human.bones; for (const o of own) o.dispose(); own.length = skin.length = 0;
      for (const m of human.skinned || []) {
        const a = m.material; if (!a || !/^(oilskin|cloth|skin)$/.test(a.name)) continue; let b = made.get(a);
        if (!b) {
          b = a.clone(); const coat = a.name === 'oilskin', was = a.onBeforeCompile, key = a.customProgramCacheKey();
          b.onBeforeCompile = (s, r) => {
            was.call(a, s, r); s.uniforms.uWet = wet; if (!coat) return; s.uniforms.uSwing = swing; s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'roughnessFactor = mix( min( 1., roughnessFactor * 1.5 + .15 ), roughnessFactor * .82, uWet );\n#include <metalnessmap_fragment>');      // dry it is dull; wet it shines
            // below the belt the coat is only cloth on two moving legs
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSwing;').replace('#include <begin_vertex>', `#include <begin_vertex>
              { float k = smoothstep( .0, -.39, position.y ) * step( -.42, position.y ); transformed.xz += uSwing.xy * k; transformed.z += uSwing.z * k * sin( position.x * 17. + uSwing.x * 40. ); }`);
          };
          b.customProgramCacheKey = () => key + (coat ? '-swing' : '-own'); made.set(a, b); own.push(b); if (a.name === 'skin') skin.push([b, b.color.clone()]);
        }
        m.material = b;
      }
    },
    sway(x, z, ripple) { swing.value.set(x, z, ripple); },
    frame(dt, yaw) {
      wet.value += (.12 + .88 * Math.min(1, P.wet * 1.15) - wet.value) * Math.min(1, dt * 1.5); if (aged !== null) { if (!ctx.camHold) M.age(null); else { const b = ctx.state.lamp.beam; b.locked = true; b.yaw = yaw + 1.4 + (ctx.time.now * .45) % 3.5; } } /* the beam goes round behind him, never through his own hands */ if (!P.coat || P.wet < .22 || P.inWater > .5 || P.caught > 0) return;
      dripT -= dt; if (dripT > 0) return; dripT = (.16 + .9 * (1 - P.wet)) * (.5 + rnd()); const a = rnd() * 6.283, c = Math.cos(yaw), s = Math.sin(yaw), x = Math.cos(a) * .21, z = Math.sin(a) * .17;       // from the hem, all round
      v.set(P.x + x * c - z * s, P.y + .57, P.z + x * s + z * c); ctx.sys.particles?.burst?.('drip', v, { n: 1, spread: .02, y: -.2 }); if (P.room !== 'outside' && ++n % 3 === 0) ctx.sys.audio?.play?.('drip', { pos: v.setY(P.y), gain: .16, ref: 1.2 });
    },
    age(k) { // sixty years in forty seconds: thinner, paler, spotless cold hands
      if (aged === null && k !== null) P.flash = false; aged = k; const q = k ?? 0; if (!bones) return; for (const s of ['L', 'R']) { const t = 1 - .24 * q; bones['hand' + s]?.scale.set(t, 1 - .03 * q, t); bones['fore' + s] && bones['twist' + s]?.scale.set(1 - .2 * q, 1, 1 - .2 * q); } for (const [m, c] of skin) m.color.copy(c).lerp(PALE, q * .6); if (k === null && rail) { rail.removeFromParent(); rail = null; }
    },
    rail(eye, yaw) {
      if (!rail) { rail = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x2c2a25, metalness: .75, roughness: .5 }), bar = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, 2.6, 14).rotateZ(Math.PI / 2), m); rail.add(bar); for (const x of [-.95, .95]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, 1.1, 8).translate(x, -.55, 0), m); rail.add(p); } rail.traverse(o => { o.castShadow = o.receiveShadow = true; }); ctx.scene.add(rail); }
      rail.position.set(eye.x + Math.sin(yaw) * .50, eye.y - .40, eye.z - Math.cos(yaw) * .50); rail.rotation.y = -yaw; return rail.position;
    },
  };
  return M;
}
const PALE = new THREE.Color(.95, .98, 1.02);
export function makeBell() {
  const g = new THREE.Group(), pts = [[.006, 0], [.020, .002], [.031, .010], [.036, .024], [.039, .045], [.045, .064], [.056, .080], [.066, .088], [.067, .092], [.058, .090], [.040, .066], [.033, .040], [.028, .020], [.004, .010]].map(p => new THREE.Vector2(p[0], p[1] + .062));
  const brass = new THREE.MeshStandardMaterial({ color: 0x8a6a2c, metalness: .92, roughness: .38, side: THREE.DoubleSide }), wood = new THREE.MeshStandardMaterial({ color: 0x21150d, roughness: .6 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), brass), new THREE.Mesh(new THREE.LatheGeometry([[.001, -.066], [.013, -.062], [.017, -.048], [.013, -.024], [.016, .01], [.014, .04], [.009, .058], [.008, .066]].map(p => new THREE.Vector2(...p)), 16), wood), new THREE.Mesh(new THREE.SphereGeometry(.011, 10, 8).translate(0, .146, 0), brass)); g.traverse(o => { o.castShadow = true; }); return g;
}
