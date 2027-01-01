// The lightning bolt itself: one main channel and a few branches, drawn as thin glowing ribbons for a few hundredths of a second.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
const MAIN = 44, BR = 6, BN = 11, SEG = MAIN + BR * BN;
export function createBolt(scene) {
  const rng = makeRng(77), pos = new Float32Array(SEG * 4 * 3), side = new Float32Array(SEG * 4), idx = []; for (let i = 0; i < SEG; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aSide', new THREE.BufferAttribute(side, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  const u = { uI: { value: 0 }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uW: { value: 3 }, uHaze: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'attribute float aSide; uniform vec3 uRight; uniform float uW, uHaze; varying float vS, vH; void main(){ vS=sign(aSide); vec3 q=position-cameraPosition; vH=mix(1.,min(90.,exp(1.15/(max(q.y,0.)/length(q)+.06)-1.3)),uHaze)*min(1.,.25+abs(aSide)); float d=-(viewMatrix*vec4(position,1.)).z, w=max(uW*abs(aSide),d*.0042*(.35+.65*abs(aSide))*step(.001,abs(aSide))); gl_Position=projectionMatrix*viewMatrix*vec4(position+uRight*vS*w,1.); }',
    fragmentShader: 'uniform float uI; varying float vS, vH; // vH: burns through the rain haze that lies thickest near the sea\n void main(){ float a=1.-abs(vS); gl_FragColor=vec4(vec3(.72,.8,1.)*(pow(a,2.)*.9+smoothstep(.45,.85,a)*8.)*uI*vH,1.); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = -900; mesh.name = 'bolt'; scene.add(mesh);
  // seg: a, b are metres to the side, ay, by metres up
  let n = 0, ox = 0, oy = 0, oz = 0, rx = 1, rz = 0; const seg = (a, ay, b, by, wa, wb) => { const ax = ox + rx * a, az = oz + rz * a, bx = ox + rx * b, bz = oz + rz * b; ay += oy; by += oy; const q = n * 12, s = n * 4; n++; for (let k = 0; k < 2; k++) { pos[q + k * 3] = ax; pos[q + k * 3 + 1] = ay; pos[q + k * 3 + 2] = az; pos[q + 6 + k * 3] = bx; pos[q + 7 + k * 3] = by; pos[q + 8 + k * 3] = bz; } side[s] = -wa; side[s + 1] = wa; side[s + 2] = -wb; side[s + 3] = wb; };
  return {
    // Foot of the bolt at (x,y0,z), cloud base at y1. (dx,dz) points from the camera to it.
    strike(x, y0, z, y1, dx, dz, scale, haze) {
      u.uHaze.value = haze;
      n = 0; ox = x; oy = y0; oz = z; rx = -dz; rz = dx; u.uRight.value.set(rx, 0, rz); u.uW.value = scale; const H = y1 - y0, step = H / MAIN; let px = (rng() - .5) * H * .5, py = H, vx = 0, b = 0;
      for (let i = 0; i < MAIN; i++) { const left = MAIN - i, nx = i === MAIN - 1 ? 0 : px - px / left + (vx = vx * .35 + (rng() - .5) * step * 1.9), ny = py - step, w = 1 - .35 * i / MAIN; seg(px, py, nx, ny, w, w);
        if (b < BR && i > 4 && i < MAIN - 10 && rng() < .2) { b++; let qx = nx, qy = ny; const d = (rng() < .5 ? -1 : 1) * (.7 + rng() * .9); for (let k = 0; k < BN; k++) { const ex = qx + (d * .7 + (rng() - .5) * 1.7) * step * .8, ey = qy - step * (.35 + rng() * .7); seg(qx, qy, ex, ey, .5 * (1 - k / BN) + .08, .5 * (1 - (k + 1) / BN) + .05); qx = ex; qy = ey; } }
        px = nx; py = ny; }
      while (n < SEG) seg(0, -999, 0, -999, 0, 0); g.attributes.position.needsUpdate = g.attributes.aSide.needsUpdate = true;
    },
    show(i) { mesh.visible = i > .01; u.uI.value = i; },
  };
}
