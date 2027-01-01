// Openings in the baked ground: the mouth of the Throat, the grave that is dug deeper each night and the deep tide pool. The ground's own material
// learns to leave these out, for the picture and for shadows, so a light shines down into them. Nothing else about the ground changes.
// CUT.grave {x, z, hx, hz} and CUT.pool {x, z, r} may be read by the files that build what is inside.
import * as THREE from 'three';
export const CUT = {
  mouth: { a: [-12.72, .56, -36.25], b: [-11.83, .5, -33.38], r: 1.7 },     // the cliff at the back of the gully, along the axis of the cave
  grave: { x: -19.75, z: -22.85, hx: .42, hz: .92 }, pool: { x: 20.4, z: -39.2, r: .78 },
};
const U = { uCA: { value: new THREE.Vector4(...CUT.mouth.a, CUT.mouth.r) }, uCB: { value: new THREE.Vector4(...CUT.mouth.b, 0) }, uCG: { value: new THREE.Vector4(CUT.grave.x, CUT.grave.z, CUT.grave.hx, CUT.grave.hz) }, uCP: { value: new THREE.Vector3(CUT.pool.x, CUT.pool.z, CUT.pool.r) } };
const PARS = 'uniform vec4 uCA,uCB,uCG; uniform vec3 uCP;\n', BODY = (p) => `{ vec3 cab=uCB.xyz-uCA.xyz; float ch=clamp(dot(${p}-uCA.xyz,cab)/dot(cab,cab),0.,1.); vec3 cdv=(${p}-uCA.xyz-cab*ch)*vec3(1.,1.38,1.); if(ch>0.&&length(cdv)<uCA.w) discard; if(abs(${p}.x-uCG.x)<uCG.z&&abs(${p}.z-uCG.y)<uCG.w) discard; if(distance(${p}.xz,uCP.xy)<uCP.z) discard; }`;
export function cutGround(ctx) {
  const g = ctx.sys.ground?.group; if (!g) return 0; const mats = new Set(); let n = 0; const box = new THREE.Box3(), areas = [[-13, -35, 4], [CUT.grave.x, CUT.grave.z, 1.4], [CUT.pool.x, CUT.pool.z, 1.2]];
  const depth = new THREE.MeshDepthMaterial(); depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCW;').replace('#include <project_vertex>', '#include <project_vertex>\nvCW=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCW;\n' + PARS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + BODY('vCW')); };
  g.updateMatrixWorld(true); g.traverse(m => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); mats.add(m.material); if (areas.some(([x, z, r]) => x + r > box.min.x && x - r < box.max.x && z + r > box.min.z && z - r < box.max.z)) { m.customDepthMaterial = depth; n++; } });
  for (const m of mats) { const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + BODY('vWP')); }; m.customProgramCacheKey = () => key + 'cut'; m.needsUpdate = true; }
  return n;
}
