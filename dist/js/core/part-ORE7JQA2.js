// js/render/glow.js
import * as THREE from "three";
var fog = null;
import("../render/render-fog.js").then((m) => {
  fog = m;
}).catch(() => {
});
function makeGlow(ctx, n, { min = 3, max = 260 } = {}) {
  const g = new THREE.BufferGeometry(), dyn = (k, s) => {
    const a = new THREE.BufferAttribute(new Float32Array(n * s), s);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a);
    return a;
  }, pos = dyn("position", 3), tint = dyn("tint", 3), size = dyn("size", 1);
  const m = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 300 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexShader: `attribute vec3 tint; attribute float size; uniform float uScale; varying vec3 vT; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); float d = max(-mv.z, .5); vT = tint; gl_PointSize = clamp(size * uScale / d, ${min.toFixed(1)}, ${max.toFixed(1)}); mv.xyz *= max(.6, 1. - .6 / d); gl_Position = projectionMatrix * mv; }`, fragmentShader: "varying vec3 vT; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); float a = exp(-r * 26.) + .12 * exp(-r * 6.) + .02 * max(0., 1. - r); gl_FragColor = vec4(vT * a * max(0., 1. - r), 1.); }" });
  const mesh = new THREE.Points(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.name = "glow";
  ctx.scene.add(mesh);
  const C = new THREE.Vector3();
  return { mesh, begin() {
    ctx.camera.getWorldPosition(C);
    m.uniforms.uScale.value = (ctx.renderer?.domElement.height || 720) / 2 / Math.tan((ctx.camera.fov || 70) * Math.PI / 360);
  }, set(i, x, y, z, c, k, metres) {
    const d = Math.hypot(x - C.x, y - C.y, z - C.z), t = fog?.fogBetween ? fog.fogBetween(C.y, y, d) : Math.exp(-d * (ctx.state.weather.fog || 0) * 0.02), a = k * Math.pow(Math.max(t, 1e-4), 0.5);
    pos.setXYZ(i, x, y, z);
    tint.setXYZ(i, c[0] * a, c[1] * a, c[2] * a);
    size.setX(i, metres * (1 + (1 - t) * 2));
  }, done() {
    pos.needsUpdate = tint.needsUpdate = size.needsUpdate = true;
  } };
}

export {
  makeGlow
};
