// More of the keeper's body: the coat (it swings, gets wet, shines and drips), hands that grow old (Ending 1), Captain Crowe's hand bell (Ending 2).
// createMore(ctx) -> dress(human) gives him his own copies of the coat, cloth and skin materials; sway(x, z, ripple) metres at the hem; frame(dt, yaw) wetness and drips;
// Without the yellow coat (P.coat false) the same garment is a dark wool one, and his trousers are drawn in under it so they never come through the cloth.
// age(k 0..1 | null) thins and pales the hands; rail(eye, yaw) a brass rail under his hands, returns it; makeBell() the bell, mouth along +Y
import * as THREE from 'three';
export function createMore(ctx) {
  const P = ctx.state.player, wet = { value: .3 }, worn = { value: 1 }, swing = { value: new THREE.Vector3() }, v = new THREE.Vector3(), own = [], skin = []; let bones = null, dripT = 1, seed = 9, rail = null, aged = null, n = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const M = {
    wet, get aged() { return aged; },
    dress(human) {
      const made = new Map(); bones = human.bones; for (const o of own) o.dispose(); own.length = skin.length = 0;
      for (const m of human.skinned || []) {
        const a = m.material; if (!a || !/^(oilskin|cloth|skin)$/.test(a.name)) continue; let b = made.get(a); if (a.name === 'oilskin') cuffs(m);
        if (!b) {
          b = a.clone(); const coat = a.name === 'oilskin', was = a.onBeforeCompile, key = a.customProgramCacheKey();
          b.onBeforeCompile = (s, r) => {
            was.call(a, s, r); s.uniforms.uWet = wet; if (a.name === 'cloth') s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed -= normalize( normal ) * .034 * smoothstep( .16, .02, position.y );'); if (!coat) return; s.uniforms.uSwing = swing; s.uniforms.uWorn = worn;
            s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWorn; varying float vCoat;').replace('#include <roughnessmap_fragment>', 'float cOff = ( 1. - uWorn ) * vCoat; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .030, .035, .044 ) * ( .35 + 2. * dot( diffuseColor.rgb, vec3( .333 ) ) ), cOff );\n#include <roughnessmap_fragment>')
              .replace('#include <metalnessmap_fragment>', 'roughnessFactor = mix( mix( min( 1., roughnessFactor * 1.5 + .15 ), roughnessFactor * .82, uWet ), 1., cOff ); hFilm *= 1. - .8 * cOff;\n#include <metalnessmap_fragment>');      // dry it is dull; wet it shines
            // below the belt the coat is only cloth on two moving legs
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSwing; varying float vCoat;').replace('#include <begin_vertex>', `#include <begin_vertex>
              vCoat = step( -.42, position.y ); { float k = smoothstep( .0, -.39, position.y ) * vCoat; transformed.xz += uSwing.xy * k + normalize( position.xz + 1e-4 ) * .014 * smoothstep( .05, -.12, position.y ) * vCoat; transformed.z += uSwing.z * k * sin( position.x * 17. + uSwing.x * 40. ); }`);
          };
          b.customProgramCacheKey = () => key + (coat ? '-swing' : '-own'); made.set(a, b); own.push(b); if (a.name === 'skin') skin.push([b, b.color.clone()]);
        }
        m.material = b;
      }
    },
    sway(x, z, ripple) { swing.value.set(x, z, ripple); },
    frame(dt, yaw) {
      worn.value += ((P.coat ? 1 : 0) - worn.value) * (dt > 0 ? Math.min(1, dt * 9) : 1); wet.value += (.12 + .88 * Math.min(1, P.wet * 1.15) - wet.value) * Math.min(1, dt * 1.5); if (aged !== null) { if (!ctx.camHold) M.age(null); else { const b = ctx.state.lamp.beam; b.locked = true; b.yaw = yaw + 1.4 + (ctx.time.now * .45) % 3.5; } } /* the beam goes round behind him, never through his own hands */ if (!P.coat || P.wet < .22 || P.inWater > .5 || P.caught > 0) return;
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
// three points of each cuff were baked 3 cm too long and stood up like thorns: bring them back to the hem
function cuffs(m) {
  const g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, v = new THREE.Vector3(), q = new THREE.Matrix4(); if (g.userData.cuffs || !p || !si) return; g.userData.cuffs = true;
  for (const s of ['L', 'R']) { const B = m.skeleton.bones, i = B.findIndex(b => b.name === 'fore' + s), h = B.find(b => b.name === 'hand' + s); if (i < 0 || !h) continue; const M = q.copy(m.skeleton.boneInverses[i]).multiply(m.bindMatrix), back = M.clone().invert(), ys = []; for (let n = 0; n < p.count; n++) if (new RegExp('^(fore|twist|hand)' + s + '$').test(B[si.getX(n)].name)) ys.push([n, v.fromBufferAttribute(p, n).applyMatrix4(M).y]);
    ys.sort((a, b) => a[1] - b[1]); const hem = ys[Math.min(12, ys.length - 1)]?.[1]; for (const [n, y] of ys) { if (y > hem - .006) break; v.fromBufferAttribute(p, n).applyMatrix4(M); v.y = hem; v.applyMatrix4(back); p.setXYZ(n, v.x, v.y, v.z); } } p.needsUpdate = true;
}
const PALE = new THREE.Color(.95, .98, 1.02);
export function makeBell() {
  const g = new THREE.Group(), pts = [[.006, 0], [.020, .002], [.031, .010], [.036, .024], [.039, .045], [.045, .064], [.056, .080], [.066, .088], [.067, .092], [.058, .090], [.040, .066], [.033, .040], [.028, .020], [.004, .010]].map(p => new THREE.Vector2(p[0], p[1] + .062));
  const brass = new THREE.MeshStandardMaterial({ color: 0x8a6a2c, metalness: .92, roughness: .38, side: THREE.DoubleSide }), wood = new THREE.MeshStandardMaterial({ color: 0x21150d, roughness: .6 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), brass), new THREE.Mesh(new THREE.LatheGeometry([[.001, -.066], [.013, -.062], [.017, -.048], [.013, -.024], [.016, .01], [.014, .04], [.009, .058], [.008, .066]].map(p => new THREE.Vector2(...p)), 16), wood), new THREE.Mesh(new THREE.SphereGeometry(.011, 10, 8).translate(0, .146, 0), brass)); g.traverse(o => { o.castShadow = true; }); return g;
}
